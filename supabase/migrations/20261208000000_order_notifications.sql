begin;

create table public.order_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  status text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index order_notifications_user_read_created_at_idx
  on public.order_notifications (user_id, read_at, created_at desc);

alter table public.order_notifications enable row level security;

revoke all on public.order_notifications from public, anon, authenticated;
grant select on public.order_notifications to authenticated;
grant update (read_at) on public.order_notifications to authenticated;

create policy order_notifications_read on public.order_notifications for select to authenticated
using (user_id = (select auth.uid()));

create policy order_notifications_mark_read on public.order_notifications for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create function public.notify_order_status_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status
    and (select auth.uid()) is distinct from new.user_id then
    insert into public.order_notifications (user_id, order_id, status)
    values (new.user_id, new.id, new.status);
  end if;
  return new;
end;
$$;

revoke execute on function public.notify_order_status_change() from public, anon, authenticated;

create trigger orders_notify_status_change
after update of status on public.orders
for each row execute function public.notify_order_status_change();

do $$
begin
  alter publication supabase_realtime add table public.order_notifications;
exception
  when duplicate_object then null;
end;
$$;

commit;
