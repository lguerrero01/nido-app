begin;

-- Conservar el nombre más antiguo cuando ya hay variantes duplicadas.
lock table public.profiles in share row exclusive mode;

do $$
declare
  previous_checks text[];
begin
  if exists (select 1 from public.profiles where username is not null group by lower(username) having count(*) > 1) then
    -- Las filas antiguas también pueden tener datos fuera de los CHECK NOT VALID de perfil.
    select array_agg(format('add constraint %I %s', conname, pg_get_constraintdef(oid)))
      into previous_checks
    from pg_constraint
    where conrelid = 'public.profiles'::regclass and contype = 'c' and not convalidated;
    if previous_checks is not null then
      execute (
        select 'alter table public.profiles ' || string_agg(format('drop constraint %I', conname), ', ')
        from pg_constraint
        where conrelid = 'public.profiles'::regclass and contype = 'c' and not convalidated
      );
    end if;

    with ranked as (
      select id, row_number() over (partition by lower(username) order by created_at, id) as position
      from public.profiles where username is not null
    )
    update public.profiles as p set username = null
    from ranked where p.id = ranked.id and ranked.position > 1;

    if previous_checks is not null then
      execute 'alter table public.profiles ' || array_to_string(previous_checks, ', ');
    end if;
  end if;
end;
$$;

create unique index if not exists profiles_username_ci_key on public.profiles (lower(username));

alter table public.profiles
  drop constraint if exists profiles_username_format,
  add constraint profiles_username_format check (username collate "C" ~ '^[A-Za-z0-9._]{3,24}$') not valid;

create or replace function public.community_display_name(username text, full_name text)
returns text language sql immutable set search_path = '' as $$
  select coalesce(
    case when username collate "C" ~ '^[A-Za-z0-9._]{3,24}$'
      or btrim(username) ~ '^[[:alpha:]][[:alnum:]_.-]{0,39}$' then btrim(username) end,
    substring(ltrim(full_name) from '^[[:alpha:]][[:alpha:]''’-]*(?=[[:space:]]|$)'),
    'Usuario de Nido'
  );
$$;

create or replace function public.community_display_name(username text, full_name text, is_admin boolean)
returns text language sql immutable set search_path = '' as $$
  select case when is_admin then 'Nido' else public.community_display_name(username, full_name) end;
$$;

revoke execute on function public.community_display_name(text, text, boolean) from public;
grant execute on function public.community_display_name(text, text, boolean) to anon, authenticated;

create or replace view public.public_reviews with (security_barrier = true) as
select r.*, public.community_display_name(p.username, p.full_name, p.role = 'admin') as author_name,
  p.role = 'admin' as author_is_admin
from public.product_reviews as r join public.profiles as p on p.id = r.user_id
where not r.hidden;

create or replace view public.public_community_posts with (security_barrier = true) as
select c.*, public.community_display_name(p.username, p.full_name, p.role = 'admin') as author_name,
  p.role = 'admin' as author_is_admin
from public.community_posts as c join public.profiles as p on p.id = c.user_id
where not c.hidden;

create or replace view public.public_community_comments with (security_barrier = true) as
select c.*, public.community_display_name(p.username, p.full_name, p.role = 'admin') as author_name,
  p.role = 'admin' as author_is_admin
from public.community_comments as c
join public.community_posts as post on post.id = c.post_id
join public.profiles as p on p.id = c.user_id
where not c.hidden and not post.hidden;

create or replace view public.community_moderation with (security_barrier = true) as
with content as (
  select id, user_id, 'review'::text as target_type, comment as body, rating, hidden, created_at
  from public.product_reviews
  union all
  select id, user_id, 'post', body, null, hidden, created_at from public.community_posts
  union all
  select id, user_id, 'comment', body, null, hidden, created_at from public.community_comments
)
select c.*, public.community_display_name(p.username, p.full_name, p.role = 'admin') as author_name,
  p.role = 'admin' as author_is_admin
from content as c join public.profiles as p on p.id = c.user_id
where (select public.is_admin());

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('product', 'community', 'announcement')),
  title text not null,
  body text not null,
  url text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc, id desc);
create index if not exists notifications_user_unread_idx on public.notifications (user_id) where read_at is null;

alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
grant select, update (read_at) on public.notifications to authenticated;
grant select, insert, update, delete on public.notifications to service_role;

drop policy if exists notifications_read_own on public.notifications;
create policy notifications_read_own on public.notifications for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists notifications_mark_read on public.notifications;
create policy notifications_mark_read on public.notifications for update to authenticated
using (user_id = (select auth.uid()) and read_at is null)
with check (user_id = (select auth.uid()) and read_at is not null);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;

create or replace function public.notify_broadcast()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'products' then
    insert into public.notifications (user_id, kind, title, body, url)
    select id, 'product', 'Nuevo producto en la tienda', new.name, '/tienda/producto/' || new.id
    from public.profiles;
  elsif tg_table_name = 'announcements' then
    insert into public.notifications (user_id, kind, title, body, url)
    select id, 'announcement', new.title, 'Hay un nuevo comunicado de Nido.', '/novedades'
    from public.profiles;
  end if;
  return new;
end;
$$;

create or replace function public.notify_community_comment()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, kind, title, body, url)
  select post.user_id, 'community', 'Nuevo comentario', 'Alguien comentó tu publicación.',
    '/comunidad/' || post.id
  from public.community_posts as post
  where post.id = new.post_id and not post.hidden and post.user_id <> new.user_id;
  return new;
end;
$$;

revoke execute on function public.notify_broadcast(), public.notify_community_comment()
  from public, anon, authenticated;

drop trigger if exists notify_new_product on public.products;
create trigger notify_new_product after insert on public.products
for each row when (new.active) execute function public.notify_broadcast();

drop trigger if exists notify_new_announcement on public.announcements;
create trigger notify_new_announcement after insert on public.announcements
for each row when (new.published) execute function public.notify_broadcast();

drop trigger if exists notify_new_comment on public.community_comments;
create trigger notify_new_comment after insert on public.community_comments
for each row when (not new.hidden) execute function public.notify_community_comment();

alter table public.subscriptions
  add column if not exists cancel_at_period_end boolean not null default false,
  add column if not exists canceled_at timestamptz;

alter policy subscription_insert_pending on public.subscriptions
with check (
  user_id = (select auth.uid()) and status = 'pending'
  and starts_at is null and ends_at is null
  and not cancel_at_period_end and canceled_at is null
  and public.payment_reference_error(payment_reference, payment_method) is null
);

-- El bloqueo por usuario serializa la solicitud, la activación y el cambio de renovación.
create or replace function public.limit_pending_subscription()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('subscription:' || new.user_id::text, 0));
  if exists (
    select 1 from public.subscriptions
    where user_id = new.user_id and (
      status = 'pending' or (status = 'active' and starts_at > now())
      or (status = 'active' and ends_at > now() and cancel_at_period_end)
    )
  ) then
    raise exception 'Revisa tu membresía antes de enviar otro pago.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_pending_subscription() from public, anon, authenticated;
drop trigger if exists limit_pending_subscription on public.subscriptions;
create trigger limit_pending_subscription before insert on public.subscriptions
for each row when (new.status = 'pending') execute function public.limit_pending_subscription();

create or replace function public.activate_subscription(subscription_id uuid)
returns void language plpgsql set search_path = '' as $$
declare
  uid uuid;
  previous public.subscriptions;
  start_at timestamptz;
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede activar membresías' using errcode = '42501';
  end if;

  select user_id into uid from public.subscriptions where id = subscription_id and status = 'pending';
  if not found then
    raise exception 'La membresía no existe o no está pendiente' using errcode = 'P0002';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('subscription:' || uid::text, 0));

  select * into previous from public.subscriptions
  where user_id = uid and status = 'active' and ends_at > now()
  order by ends_at desc, id desc limit 1;
  start_at := coalesce(previous.ends_at, now());

  update public.subscriptions as s
  set status = 'active', starts_at = start_at, ends_at = start_at + make_interval(days => p.duration_days),
      cancel_at_period_end = coalesce(previous.cancel_at_period_end, false), canceled_at = previous.canceled_at
  from public.membership_plans as p
  where s.id = subscription_id and s.status = 'pending' and p.id = s.plan_id;
  if not found then
    raise exception 'La membresía no existe o no está pendiente' using errcode = 'P0002';
  end if;

  if previous.cancel_at_period_end then
    update public.subscriptions set cancel_at_period_end = false, canceled_at = null where id = previous.id;
  end if;
end;
$$;

create or replace function public.set_subscription_cancellation(cancel_at_end boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null or cancel_at_end is null then
    raise exception 'Solicitud no válida.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('subscription:' || uid::text, 0));
  if not exists (
    select 1 from public.subscriptions
    where user_id = uid and status = 'active' and starts_at <= now() and ends_at > now()
  ) then
    raise exception 'No tienes una membresía activa.' using errcode = 'P0002';
  end if;

  -- Los períodos ya pagados conservan su vigencia.
  update public.subscriptions
  set cancel_at_period_end = cancel_at_end,
      canceled_at = case when cancel_at_end then coalesce(canceled_at, now()) end
  where id = (
    select id from public.subscriptions
    where user_id = uid and status = 'active' and ends_at > now()
    order by ends_at desc, id desc limit 1
  );
end;
$$;

revoke execute on function public.set_subscription_cancellation(boolean) from public, anon, authenticated;
grant execute on function public.set_subscription_cancellation(boolean) to authenticated;

commit;
