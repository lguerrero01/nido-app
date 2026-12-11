begin;

create table public.service_request_replies (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.service_requests (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  author_is_admin boolean not null,
  body text not null check (body = btrim(body) and char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index service_request_replies_request_created_idx
  on public.service_request_replies (request_id, created_at);

alter table public.service_request_replies enable row level security;
revoke all on public.service_request_replies from public, anon, authenticated;
grant select on public.service_request_replies to authenticated;

create policy service_request_replies_read on public.service_request_replies for select to authenticated
using (
  (select public.is_admin()) or exists (
    select 1 from public.service_requests r
    where r.id = request_id and r.user_id = (select auth.uid())
  )
);

create policy account_not_suspended on public.service_request_replies as restrictive for all to authenticated
using (not (select public.is_suspended())) with check (not (select public.is_suspended()));

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('product', 'community', 'announcement', 'flock_alert', 'service_reply'));

create function public.reply_service_request(p_request_id uuid, p_body text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_author uuid := auth.uid();
  v_admin boolean := public.is_admin();
  v_body text := btrim(p_body, E' \t\n\r\f\013');
  v_request public.service_requests%rowtype;
begin
  if v_author is null then raise exception 'Inicia sesión para responder.'; end if;
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  if v_body is null or char_length(v_body) not between 1 and 2000 then
    raise exception 'La respuesta debe tener entre 1 y 2000 caracteres.';
  end if;

  select * into v_request
  from public.service_requests
  where id = p_request_id and (user_id = v_author or v_admin)
  for update;
  if not found then raise exception 'Solicitud no disponible.'; end if;
  if v_request.status = 'done' and not v_admin then
    raise exception 'Esta solicitud ya fue resuelta.';
  end if;

  insert into public.service_request_replies (request_id, author_id, author_is_admin, body)
  values (p_request_id, v_author, v_admin, v_body);

  if v_admin then
    insert into public.notifications (user_id, kind, title, body, url)
    values (v_request.user_id, 'service_reply', 'Respuesta a tu solicitud', left(v_body, 180),
      '/servicios/solicitudes/' || p_request_id);

    update public.service_requests set status = 'in_progress'
    where id = p_request_id and status = 'pending';
  end if;
end;
$$;

revoke execute on function public.reply_service_request(uuid, text) from public, anon, authenticated;
grant execute on function public.reply_service_request(uuid, text) to authenticated;

create function public.notify_service_request_done()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, kind, title, body, url)
  values (new.user_id, 'service_reply', 'Tu solicitud fue resuelta', left(new.message, 180),
    '/servicios/solicitudes/' || new.id);
  return new;
end;
$$;

revoke execute on function public.notify_service_request_done() from public, anon, authenticated;

create trigger notify_service_request_done
after update of status on public.service_requests
for each row when (old.status is distinct from new.status and new.status = 'done')
execute function public.notify_service_request_done();

commit;
