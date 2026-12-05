create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('pago_movil', 'transferencia', 'binance')),
  label text not null check (btrim(label) <> ''),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  instructions text,
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger payment_methods_set_updated_at
before update on public.payment_methods
for each row execute function public.set_updated_at();

alter table public.payment_methods enable row level security;
revoke all on public.payment_methods from public, anon, authenticated;
grant select, insert, update, delete on public.payment_methods to authenticated, service_role;

create policy payment_methods_read_active on public.payment_methods
for select to authenticated using (active);

create policy payment_methods_admin_all on public.payment_methods
for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

alter table public.subscriptions add column payment_method text;
