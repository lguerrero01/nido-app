begin;

alter table public.profiles add column trial_ends_at timestamptz;

create or replace function public.create_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, role, username, full_name, company_name, rif, phone, address, trial_ends_at)
  values (
    new.id,
    case new.raw_user_meta_data ->> 'role'
      when 'socio' then 'socio'::public.user_role
      else 'regular'::public.user_role
    end,
    new.raw_user_meta_data ->> 'username',
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'company_name',
    new.raw_user_meta_data ->> 'rif',
    new.raw_user_meta_data ->> 'phone',
    new.raw_user_meta_data ->> 'address',
    now() + interval '168 hours'
  );
  return new;
end;
$$;

revoke insert, update on public.profiles from authenticated;
grant insert (id, role, username, full_name, company_name, rif, phone, address, created_at),
      update (id, role, username, full_name, company_name, rif, phone, address, created_at)
on public.profiles to authenticated;

create or replace function public.has_active_membership()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and trial_ends_at > now()
  ) or exists (
    select 1 from public.subscriptions
    where user_id = auth.uid() and status = 'active' and starts_at <= now() and ends_at > now()
  );
$$;

create table public.buyback_offers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product text not null check (product in ('huevos', 'aves')),
  quantity integer not null check (quantity > 0),
  unit text not null check (
    (product = 'huevos' and unit in ('cartones', 'unidades')) or (product = 'aves' and unit = 'aves')
  ),
  expected_price_usd numeric check (
    expected_price_usd between 0.01 and 9999999999.99 and scale(expected_price_usd) <= 2
  ),
  location text not null check (char_length(location) between 1 and 1000 and location ~ '[^[:space:]]'),
  phone text not null check (phone ~ '^\+58(4(12|14|16|22|24|26)[0-9]{7}|2[0-9]{9})$'),
  notes text check (char_length(notes) <= 2000),
  status text not null default 'nuevo' check (status in ('nuevo', 'contactado', 'comprado', 'descartado')),
  created_at timestamptz not null default now()
);

create index buyback_offers_user_created on public.buyback_offers (user_id, created_at desc);

alter table public.buyback_offers enable row level security;
revoke all on public.buyback_offers from public, anon, authenticated;
grant select on public.buyback_offers to authenticated;
grant insert (product, quantity, unit, expected_price_usd, location, phone, notes),
      update (status) on public.buyback_offers to authenticated;
grant select, insert, update, delete on public.buyback_offers to service_role;

create policy buyback_read on public.buyback_offers for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy buyback_insert on public.buyback_offers for insert to authenticated
with check (user_id = (select auth.uid()) and status = 'nuevo');

create policy buyback_admin_update on public.buyback_offers for update to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

create function public.limit_buyback_offers()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- Serializa los envíos de una misma cuenta.
  perform pg_advisory_xact_lock(hashtextextended('buyback:' || new.user_id::text, 0));
  if (
    select count(*) from public.buyback_offers
    where user_id = new.user_id and created_at > now() - interval '24 hours'
  ) >= 5 then
    raise exception 'Puedes enviar hasta 5 ofertas cada 24 horas.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_buyback_offers() from public, anon, authenticated;
create trigger limit_buyback_offers before insert on public.buyback_offers
for each row execute function public.limit_buyback_offers();

commit;
