begin;

create table public.flocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('layers', 'broilers')),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  arrival_date date not null check (isfinite(arrival_date)),
  arrival_age_weeks integer not null check (arrival_age_weeks >= 1),
  arrival_condition text not null check (char_length(btrim(arrival_condition)) between 1 and 120),
  initial_count integer not null check (initial_count > 0),
  end_week integer not null,
  closed_at timestamptz check (isfinite(closed_at)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_week between arrival_age_weeks and case when kind = 'layers' then 80 else 7 end)
);

create index flocks_user_idx on public.flocks (user_id);

create table public.flock_weeks (
  id uuid primary key default gen_random_uuid(),
  flock_id uuid not null references public.flocks (id) on delete cascade,
  week integer not null check (week between 1 and 80),
  feed_g numeric check (feed_g between 0 and 1000),
  water_ml numeric check (water_ml between 0 and 5000),
  temperature_c numeric check (temperature_c between -30 and 65),
  humidity_pct numeric check (humidity_pct between 0 and 100),
  light_hours numeric check (light_hours between 0 and 24),
  weight_g numeric check (weight_g between 0 and 15000),
  vaccines jsonb not null default '{}' check (
    jsonb_typeof(vaccines) = 'object'
    and not jsonb_path_exists(vaccines, '$.* ? (@.type() != "boolean")')
  ),
  eggs_collected integer check (eggs_collected >= 0),
  laying_pct numeric check (laying_pct between 0 and 100),
  sick_notes text check (char_length(sick_notes) <= 2000),
  mortality integer not null default 0 check (mortality >= 0),
  observations text check (char_length(observations) <= 2000),
  updated_at timestamptz not null default now(),
  unique (flock_id, week)
);

create table public.flock_alerts (
  id uuid primary key default gen_random_uuid(),
  flock_id uuid not null references public.flocks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  week integer check (week between 1 and 80),
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index flock_alerts_flock_idx on public.flock_alerts (flock_id, created_at desc);
create index flock_alerts_user_idx on public.flock_alerts (user_id);

create function public.flock_current_week(p_arrival date, p_age integer, p_closed timestamptz)
returns integer language sql stable set search_path = '' as $$
  select case when day < p_arrival then 0 else p_age + (day - p_arrival) / 7 end
  from (select (coalesce(p_closed, now()) at time zone 'America/Caracas')::date as day) as local_date;
$$;

create function public.prepare_flock()
returns trigger language plpgsql set search_path = '' as $$
declare
  first_record integer;
  last_record integer;
  losses bigint;
begin
  if tg_op = 'INSERT' then
    new.end_week := coalesce(new.end_week, case when new.kind = 'layers' then 80 else 6 end);
    new.created_at := now();
  elsif (new.kind, new.arrival_date, new.arrival_age_weeks, new.initial_count, new.end_week, new.closed_at)
    is distinct from (old.kind, old.arrival_date, old.arrival_age_weeks, old.initial_count, old.end_week, old.closed_at)
  then
    select min(week), max(week), coalesce(sum(mortality), 0)
    into first_record, last_record, losses
    from public.flock_weeks where flock_id = old.id;

    if (first_record is not null and new.kind <> old.kind)
      or first_record < new.arrival_age_weeks or last_record > new.end_week
      or losses > new.initial_count
      or last_record > public.flock_current_week(new.arrival_date, new.arrival_age_weeks, new.closed_at)
    then
      raise exception 'Los datos del lote deben incluir los registros semanales existentes.' using errcode = '23514';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger prepare_flock before insert or update on public.flocks
for each row execute function public.prepare_flock();

create function public.prepare_flock_week()
returns trigger language plpgsql set search_path = '' as $$
declare
  lot public.flocks;
begin
  if tg_op = 'UPDATE' and (new.flock_id, new.week) is distinct from (old.flock_id, old.week) then
    raise exception 'No se puede mover un registro a otro lote o semana.' using errcode = '23514';
  end if;
  -- Serializa la edición del lote y las cargas semanales, incluso si se insertan a la vez.
  update public.flocks set updated_at = now() where id = new.flock_id returning * into lot;
  if not found or new.week not between lot.arrival_age_weeks and lot.end_week
    or lot.closed_at is not null
    or new.week > public.flock_current_week(lot.arrival_date, lot.arrival_age_weeks, null)
  then
    raise exception 'Esta semana no está disponible para registrar datos.' using errcode = '23514';
  end if;

  if (lot.kind <> 'layers' or new.week < 18) and num_nonnulls(new.eggs_collected, new.laying_pct) > 0 then
    raise exception 'Esta semana no admite datos de postura.' using errcode = '23514';
  end if;

  if new.mortality + (
    select coalesce(sum(mortality), 0) from public.flock_weeks
    where flock_id = new.flock_id and week <> new.week
  ) > lot.initial_count then
    raise exception 'La mortalidad acumulada supera la cantidad inicial de aves.' using errcode = '23514';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger prepare_flock_week before insert or update on public.flock_weeks
for each row execute function public.prepare_flock_week();

do $$
declare
  table_name text;
begin
  foreach table_name in array array['flocks', 'flock_weeks', 'flock_alerts'] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from public, anon, authenticated', table_name);
    execute format(
      'create policy account_not_suspended on public.%I as restrictive for all to authenticated
       using (not (select public.is_suspended())) with check (not (select public.is_suspended()))',
      table_name
    );
  end loop;
end;
$$;

grant select, insert, delete on public.flocks, public.flock_weeks to authenticated;
grant update (kind, name, arrival_date, arrival_age_weeks, arrival_condition, initial_count, end_week, closed_at, updated_at)
  on public.flocks to authenticated;
-- PostgREST incluye las columnas del conflicto en el UPDATE del upsert.
grant update (flock_id, week, feed_g, water_ml, temperature_c, humidity_pct, light_hours, weight_g,
  vaccines, eggs_collected, laying_pct, sick_notes, mortality, observations)
  on public.flock_weeks to authenticated;
grant select on public.flock_alerts to authenticated;
grant select, insert, update, delete on public.flocks, public.flock_weeks, public.flock_alerts to service_role;

create policy flock_owner on public.flocks for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy flock_admin_read on public.flocks for select to authenticated using ((select public.is_admin()));

create policy flock_week_owner on public.flock_weeks for all to authenticated
using (exists (select 1 from public.flocks f where f.id = flock_id and f.user_id = (select auth.uid())))
with check (exists (select 1 from public.flocks f where f.id = flock_id and f.user_id = (select auth.uid())));

create policy flock_week_admin_read on public.flock_weeks for select to authenticated using ((select public.is_admin()));

create policy flock_alert_read on public.flock_alerts for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('product', 'community', 'announcement', 'flock_alert'));

create function public.admin_send_flock_alert(p_flock_id uuid, p_week integer, p_message text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  lot public.flocks;
begin
  if not public.is_admin() or public.is_suspended() then
    raise exception 'Solo un administrador puede enviar alertas.' using errcode = '42501';
  end if;
  select * into lot from public.flocks where id = p_flock_id for share;
  if not found then
    raise exception 'El lote no está disponible.' using errcode = 'P0002';
  end if;
  if p_week not between lot.arrival_age_weeks and lot.end_week then
    raise exception 'La semana no pertenece al lote.' using errcode = '22023';
  end if;
  if p_message is null or char_length(btrim(p_message)) not between 1 and 2000 then
    raise exception 'Escribe un mensaje de 1 a 2000 caracteres.' using errcode = '22023';
  end if;

  insert into public.flock_alerts (flock_id, user_id, week, message, created_by)
  values (lot.id, lot.user_id, p_week, btrim(p_message), auth.uid());

  insert into public.notifications (user_id, kind, title, body, url)
  values (lot.user_id, 'flock_alert', 'Alerta sobre tu lote ' || lot.name, btrim(p_message), '/herramientas/lotes/' || lot.id);
end;
$$;

create function public.admin_list_flocks()
returns table (
  id uuid, user_id uuid, name text, kind text, closed_at timestamptz,
  full_name text, username text, email text, phone text, current_week integer,
  last_week integer, last_week_at timestamptz, last_loaded_at timestamptz, live_count bigint,
  mortality_pct numeric, alert_count bigint, initial_count integer, measurements jsonb
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() or public.is_suspended() then
    raise exception 'Solo un administrador puede consultar los lotes.' using errcode = '42501';
  end if;

  return query
  select f.id, f.user_id, f.name, f.kind, f.closed_at, p.full_name, p.username, u.email::text, p.phone,
    greatest(0, least(f.end_week, public.flock_current_week(f.arrival_date, f.arrival_age_weeks, f.closed_at))),
    data.last_week, data.last_week_at, data.last_loaded_at,
    f.initial_count - data.losses, 100.0 * data.losses / f.initial_count, alerts.total, f.initial_count,
    data.measurements
  from public.flocks f
  join public.profiles p on p.id = f.user_id
  join auth.users u on u.id = f.user_id
  cross join lateral (
    select max(w.week) as last_week, (array_agg(w.updated_at order by w.week desc))[1] as last_week_at,
      max(w.updated_at) as last_loaded_at, coalesce(sum(w.mortality), 0) as losses,
      coalesce(jsonb_agg(
        to_jsonb(w) - array['id', 'flock_id', 'vaccines', 'sick_notes', 'observations', 'updated_at']
        order by w.week
      ), '[]'::jsonb) as measurements
    from public.flock_weeks w where w.flock_id = f.id
  ) data
  cross join lateral (
    select count(*) as total from public.flock_alerts a where a.flock_id = f.id
  ) alerts
  order by data.last_loaded_at desc nulls last, f.id;
end;
$$;

revoke execute on function public.admin_send_flock_alert(uuid, integer, text), public.admin_list_flocks()
from public, anon, authenticated;
grant execute on function public.admin_send_flock_alert(uuid, integer, text), public.admin_list_flocks()
to authenticated;

commit;
