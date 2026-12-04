-- Activa una membresía pendiente (panel de administración).
-- Si el usuario ya tiene una activa, la nueva empieza cuando termina esa.
create function public.activate_subscription(subscription_id uuid)
returns void language plpgsql set search_path = '' as $$
declare
  sub public.subscriptions;
  start_at timestamptz;
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede activar membresías' using errcode = '42501';
  end if;

  select * into sub from public.subscriptions
  where id = subscription_id and status = 'pending'
  for update;
  if not found then
    raise exception 'La membresía no existe o no está pendiente' using errcode = 'P0002';
  end if;

  -- greatest ignora el null de max() cuando no hay otra membresía activa.
  select greatest(now(), max(ends_at)) into start_at
  from public.subscriptions
  where user_id = sub.user_id and status = 'active';

  update public.subscriptions as s
  set status = 'active', starts_at = start_at, ends_at = start_at + make_interval(days => p.duration_days)
  from public.membership_plans as p
  where s.id = sub.id and p.id = sub.plan_id;
end;
$$;

revoke execute on function public.activate_subscription(uuid) from public, anon;
grant execute on function public.activate_subscription(uuid) to authenticated, service_role;

-- Estados que usa el panel para las solicitudes de servicio.
alter table public.service_requests
  add constraint service_requests_status_check check (status in ('pending', 'in_progress', 'done'));
