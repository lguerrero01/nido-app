begin;

alter table public.orders
  add column if not exists payment_reference text,
  add column if not exists payment_method text,
  add column if not exists notes text,
  add column if not exists bcv_rate numeric check (bcv_rate > 0),
  add column if not exists total_bs numeric check (total_bs >= 0),
  add column if not exists updated_at timestamptz not null default now(),
  alter column status set default 'pendiente';

update public.orders
set status = case status
  when 'pending' then 'pendiente'
  when 'paid' then 'pagado'
  when 'shipped' then 'enviado'
  when 'delivered' then 'entregado'
  when 'cancelled' then 'cancelado'
  when 'canceled' then 'cancelado'
end
where status in ('pending', 'paid', 'shipped', 'delivered', 'cancelled', 'canceled');

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'));

-- Conservar la relación con profiles para mostrar el cliente en el panel.
alter table public.orders drop constraint if exists orders_auth_user_fkey;
alter table public.orders add constraint orders_auth_user_fkey
  foreign key (user_id) references auth.users (id) on delete cascade;

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
before update on public.orders for each row execute function public.set_updated_at();

alter table public.order_items
  add column if not exists name text,
  add column if not exists subtotal_usd numeric generated always as (qty * unit_price_usd) stored;

update public.order_items as i
set name = coalesce(
  (select p.name from public.products as p where p.id = i.product_id),
  (select b.breed from public.birds_for_sale as b where b.id = i.bird_id)
)
where i.name is null;

alter table public.order_items alter column name set not null;

create index if not exists orders_user_created_at_idx on public.orders (user_id, created_at desc);
create index if not exists orders_status_created_at_idx on public.orders (status, created_at desc);
create index if not exists order_items_order_id_idx on public.order_items (order_id);

revoke all on public.orders, public.order_items from public, anon, authenticated;
grant select on public.orders, public.order_items to authenticated;
grant update (status) on public.orders to authenticated;

drop policy if exists admin_all on public.orders;
drop policy if exists admin_all on public.order_items;
drop policy if exists order_access_own on public.orders;
drop policy if exists order_items_access_own on public.order_items;
drop policy if exists order_read on public.orders;
drop policy if exists order_items_read on public.order_items;
drop policy if exists order_admin_update on public.orders;

create policy order_read on public.orders for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy order_items_read on public.order_items for select to authenticated
using (exists (select 1 from public.orders as o where o.id = order_items.order_id));

create policy order_admin_update on public.orders for update to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

create or replace function public.create_order(
  items jsonb, payment_reference text, payment_method text, notes text
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  customer_id uuid := auth.uid();
  new_order_id uuid;
  rate numeric;
  inserted_count integer;
  amount numeric;
begin
  if customer_id is null then
    raise exception 'Inicia sesión para confirmar el pedido.' using errcode = '42501';
  end if;

  if nullif(trim(payment_reference), '') is null or nullif(trim(payment_method), '') is null then
    raise exception 'Indica el método y la referencia de pago.' using errcode = '22023';
  end if;

  if jsonb_typeof(items) is distinct from 'array' then
    raise exception 'Agrega artículos al carrito.' using errcode = '22023';
  end if;
  if jsonb_array_length(items) = 0 then
    raise exception 'Agrega artículos al carrito.' using errcode = '22023';
  end if;

  select r.usd_to_ves into rate
  from public.exchange_rates as r
  where r.active and r.rate_date <= (now() at time zone 'America/Caracas')::date
  order by r.rate_date desc limit 1;

  if rate is null then
    raise exception 'La tasa BCV no está disponible. Intenta más tarde.' using errcode = 'P0002';
  end if;

  insert into public.orders (user_id, payment_reference, payment_method, notes, bcv_rate)
  values (customer_id, trim(payment_reference), trim(payment_method), nullif(trim(notes), ''), rate)
  returning id into new_order_id;

  -- El catálogo tiene un solo precio, incluso para ofertas, y no tiene stock.
  with requested as (
    select * from jsonb_to_recordset(items) as item(kind text, id uuid, qty integer)
  )
  insert into public.order_items (order_id, product_id, bird_id, name, unit_price_usd, qty)
  select new_order_id, p.id, null, p.name, p.price_usd, r.qty
  from requested as r join public.products as p on p.id = r.id and p.active
  where coalesce(r.kind, 'product') = 'product' and r.qty > 0
  union all
  select new_order_id, null, b.id, b.breed, b.price_usd, r.qty
  from requested as r join public.birds_for_sale as b on b.id = r.id and b.active
  where r.kind = 'bird' and r.qty > 0;

  get diagnostics inserted_count = row_count;
  if inserted_count <> jsonb_array_length(items) then
    raise exception 'Hay artículos no disponibles o cantidades inválidas. Revisa tu carrito.' using errcode = '22023';
  end if;

  select sum(i.subtotal_usd) into amount
  from public.order_items as i where i.order_id = new_order_id;

  update public.orders set total_usd = amount, total_bs = round(amount * rate, 2)
  where id = new_order_id;

  return new_order_id;
end;
$$;

revoke execute on function public.create_order(jsonb, text, text, text) from public, anon, authenticated;
grant execute on function public.create_order(jsonb, text, text, text) to authenticated;

commit;
