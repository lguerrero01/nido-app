begin;

create type public.user_role as enum ('regular', 'socio', 'admin');
create type public.subscription_status as enum ('pending', 'active', 'expired', 'cancelled');
create type public.product_categories as enum (
  'aves', 'alimentos', 'complementos', 'vacunas', 'medicina', 'limpieza', 'equipos', 'otros'
);
create type public.service_request_type as enum (
  'asesoria', 'visita', 'vacunacion', 'despacho', 'veterinaria'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'regular',
  username text,
  full_name text,
  company_name text,
  rif text,
  phone text,
  address text,
  created_at timestamptz not null default now()
);
comment on column public.profiles.rif is 'Cédula o RIF del socio.';

create function public.create_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, role, username, full_name, company_name, rif, phone, address)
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
    new.raw_user_meta_data ->> 'address'
  );
  return new;
end;
$$;

create trigger create_profile_on_signup
after insert on auth.users for each row execute function public.create_profile();

create function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;

create function public.protect_profile_role()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.role is distinct from old.role
    and current_user in ('anon', 'authenticated') and not public.is_admin() then
    raise exception 'Solo un administrador puede cambiar el rol' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger protect_profile_role_on_update
before update of role on public.profiles for each row execute function public.protect_profile_role();

create table public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('mensual', 'anual')),
  name text not null,
  price_usd numeric(12, 2) not null check (price_usd >= 0),
  duration_days integer not null check (duration_days > 0),
  active boolean not null default true
);

insert into public.membership_plans (code, name, price_usd, duration_days) values
  ('mensual', 'Mensual', 10, 30),
  ('anual', 'Anual', 100, 365);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.membership_plans (id),
  status public.subscription_status not null default 'pending',
  starts_at timestamptz,
  ends_at timestamptz,
  payment_reference text,
  amount_usd numeric(12, 2) not null check (amount_usd >= 0),
  created_at timestamptz not null default now(),
  check (starts_at < ends_at),
  check (status <> 'active' or (starts_at is not null and ends_at is not null))
);

create index subscriptions_active_by_user on public.subscriptions (user_id, ends_at)
where status = 'active';

-- Solo consulta la membresía del usuario actual (no acepta otro uid).
create function public.has_active_membership()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.subscriptions
    where user_id = auth.uid() and status = 'active' and starts_at <= now() and ends_at > now()
  );
$$;

-- Acceso completo a Nido: admin o membresía activa. La usan RLS y el cliente (rpc).
create function public.has_full_access()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin() or public.has_active_membership();
$$;

-- El monto se toma siempre del plan, no del cliente.
create function public.set_subscription_amount()
returns trigger language plpgsql set search_path = '' as $$
begin
  select price_usd into new.amount_usd from public.membership_plans where id = new.plan_id;
  return new;
end;
$$;

create trigger subscriptions_set_amount before insert on public.subscriptions
for each row execute function public.set_subscription_amount();

revoke execute on function public.create_profile(), public.protect_profile_role(),
  public.is_admin(), public.has_active_membership(), public.has_full_access() from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.has_active_membership(), public.has_full_access() to authenticated, service_role;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category public.product_categories not null,
  name text not null,
  brand text,
  price_usd numeric(12, 2) not null check (price_usd >= 0),
  description text,
  images text[] not null default '{}',
  is_offer boolean not null default false,
  is_recommended boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
comment on column public.products.price_usd is 'El precio incluye el envío.';

create table public.birds_for_sale (
  id uuid primary key default gen_random_uuid(),
  breed text not null,
  age_weeks integer not null check (age_weeks >= 0),
  vaccines text[] not null default '{}',
  price_usd numeric(12, 2) not null check (price_usd >= 0),
  description text,
  images text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  link text,
  sort_order integer not null default 0,
  active boolean not null default true
);

create table public.exchange_rates (
  id uuid primary key default gen_random_uuid(),
  rate_date date not null unique,
  usd_to_ves numeric not null check (usd_to_ves > 0),
  source text not null,
  active boolean not null default true
);

create table public.library_sections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  parent_id uuid references public.library_sections (id),
  sort_order integer not null default 0
);

insert into public.library_sections (slug, name, sort_order) values
  ('aves', 'Aves', 1),
  ('enfermedades', 'Enfermedades', 2),
  ('vacunas-y-soluciones', 'Vacunas y soluciones', 3),
  ('ciclo-de-vacunas', 'Ciclo de vacunas', 4),
  ('edad-consumo-e-hidratacion', 'Edad consumo e hidratación', 5),
  ('cambios-de-alimentacion', 'Cambios de alimentación', 6),
  ('temperatura-y-humedad', 'Temperatura y humedad', 7),
  ('tips-bioseguridad', 'Tips/Bioseguridad', 8);

insert into public.library_sections (slug, name, parent_id, sort_order)
select child.slug, child.name, parent.id, child.sort_order
from public.library_sections as parent
cross join (values ('ponedoras', 'Ponedoras', 1), ('de-engorde', 'De engorde', 2))
  as child(slug, name, sort_order)
where parent.slug = 'aves';

create table public.library_articles (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.library_sections (id),
  slug text not null,
  title text not null,
  cover_image text,
  images text[] not null default '{}',
  body text not null,
  data jsonb not null default '{}',
  sort_order integer not null default 0,
  published boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (slug) -- la ruta /articulo/:slug lo usa como clave
);

-- La vista usa los permisos de su propietario y expone solo avances publicados.
create view public.library_article_previews with (security_invoker = false, security_barrier = true) as
select id, section_id, slug, title, cover_image from public.library_articles where published;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status text not null default 'pending',
  total_usd numeric(12, 2) not null default 0 check (total_usd >= 0),
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id),
  bird_id uuid references public.birds_for_sale (id),
  qty integer not null check (qty > 0),
  unit_price_usd numeric(12, 2) not null check (unit_price_usd >= 0),
  check (num_nonnulls(product_id, bird_id) = 1)
);

create table public.service_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  type public.service_request_type not null,
  message text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

-- Revocar permisos iniciales de la API y habilitar RLS para todas las tablas.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'membership_plans', 'subscriptions', 'products', 'birds_for_sale',
    'banners', 'exchange_rates', 'library_sections', 'library_articles', 'orders',
    'order_items', 'service_requests'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from public, anon, authenticated', table_name);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', table_name);
    execute format(
      'create policy admin_all on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))',
      table_name
    );
  end loop;

  foreach table_name in array array[
    'membership_plans', 'products', 'birds_for_sale', 'banners', 'exchange_rates'
  ] loop
    execute format('grant select on public.%I to anon', table_name);
    execute format(
      'create policy public_read_active on public.%I for select to anon, authenticated using (active)',
      table_name
    );
  end loop;
end;
$$;

create policy profile_read_own on public.profiles for select to authenticated
using (id = (select auth.uid()));
create policy profile_update_own on public.profiles for update to authenticated
using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy subscription_read_own on public.subscriptions for select to authenticated
using (user_id = (select auth.uid()));
create policy subscription_insert_pending on public.subscriptions for insert to authenticated
with check (user_id = (select auth.uid()) and status = 'pending'
  and starts_at is null and ends_at is null);

grant select on public.library_sections to anon;
create policy library_sections_public on public.library_sections for select to anon, authenticated
using (true);
create policy library_articles_members on public.library_articles for select to authenticated
using (published and (select public.has_active_membership()));

revoke all on public.library_article_previews from public, anon, authenticated;
grant select on public.library_article_previews to anon, authenticated, service_role;

create policy order_access_own on public.orders for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy order_items_access_own on public.order_items for all to authenticated
using (exists (select 1 from public.orders where id = order_items.order_id and user_id = (select auth.uid())))
with check (exists (select 1 from public.orders where id = order_items.order_id and user_id = (select auth.uid())));
create policy service_request_read_own on public.service_requests for select to authenticated
using (user_id = (select auth.uid()));
-- Solicitar servicios es un beneficio de la membresía.
create policy service_request_insert_member on public.service_requests for insert to authenticated
with check (user_id = (select auth.uid()) and (select public.has_active_membership()));

insert into storage.buckets (id, name, public)
values ('public-images', 'public-images', true)
on conflict (id) do update set public = excluded.public;

create policy public_images_read on storage.objects for select to anon, authenticated
using (bucket_id = 'public-images');
create policy public_images_admin on storage.objects for all to authenticated
using (bucket_id = 'public-images' and (select public.is_admin()))
with check (bucket_id = 'public-images' and (select public.is_admin()));

commit;
