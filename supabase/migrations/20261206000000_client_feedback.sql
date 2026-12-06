begin;

alter table public.exchange_rates
  add column if not exists usdt_rate numeric check (usdt_rate > 0 and usdt_rate < 'Infinity'::numeric);

alter table public.birds_for_sale
  add column if not exists stock integer not null default 0 check (stock >= 0);

alter table public.orders
  add column if not exists received_at timestamptz,
  add column if not exists shipping_address text,
  add column if not exists shipping_lat double precision,
  add column if not exists shipping_lng double precision;

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pendiente', 'pagado', 'enviado', 'entregado', 'recibido', 'cancelado'));

-- Los pedidos anteriores a esta migración no descontaron existencias.
alter table public.order_items
  add column if not exists stock_reserved boolean not null default false;

drop policy if exists order_admin_update on public.orders;
create policy order_admin_update on public.orders for update to authenticated
using ((select public.is_admin()) and status not in ('recibido', 'cancelado'))
with check ((select public.is_admin()) and status <> 'recibido');

create or replace function public.restore_cancelled_order_stock()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  bird record;
begin
  for bird in
    select i.bird_id, sum(i.qty) as qty
    from public.order_items as i
    where i.order_id = new.id and i.stock_reserved
    group by i.bird_id
    order by i.bird_id
  loop
    update public.birds_for_sale set stock = stock + bird.qty where id = bird.bird_id;
  end loop;

  return new;
end;
$$;

revoke execute on function public.restore_cancelled_order_stock() from public, anon, authenticated;
drop trigger if exists orders_restore_cancelled_stock on public.orders;
create trigger orders_restore_cancelled_stock
after update of status on public.orders for each row
when (new.status = 'cancelado' and old.status <> 'cancelado')
execute function public.restore_cancelled_order_stock();

create or replace function public.confirm_order_received(p_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.orders
  set status = 'recibido', received_at = now()
  where id = p_order_id and user_id = (select auth.uid()) and status = 'entregado';

  if not found then
    raise exception 'Solo puedes confirmar la recepción de un pedido tuyo que esté entregado.'
      using errcode = '42501';
  end if;
end;
$$;

revoke execute on function public.confirm_order_received(uuid) from public, anon, authenticated;
grant execute on function public.confirm_order_received(uuid) to authenticated;

drop function if exists public.create_order(jsonb, text, text, text);

create or replace function public.create_order(
  items jsonb, payment_reference text, payment_method text, notes text,
  shipping_address text, shipping_lat double precision default null, shipping_lng double precision default null
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  customer_id uuid := auth.uid();
  new_order_id uuid;
  rate numeric;
  inserted_count integer;
  amount numeric;
  bird record;
  address text := regexp_replace(shipping_address, '^[[:space:]]+|[[:space:]]+$', '', 'g');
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

  if address is null or char_length(address) < 10 then
    raise exception 'Indica una dirección de entrega de al menos 10 caracteres.' using errcode = '22023';
  end if;

  if (shipping_lat is null) <> (shipping_lng is null)
    or shipping_lat not between -90 and 90
    or shipping_lng not between -180 and 180 then
    raise exception 'Las coordenadas de entrega no son válidas.' using errcode = '22023';
  end if;

  select r.usd_to_ves into rate
  from public.exchange_rates as r
  where r.active and r.rate_date <= (now() at time zone 'America/Caracas')::date
  order by r.rate_date desc limit 1;

  if rate is null then
    raise exception 'La tasa BCV no está disponible. Intenta más tarde.' using errcode = 'P0002';
  end if;

  insert into public.orders (user_id, payment_reference, payment_method, notes, bcv_rate,
    shipping_address, shipping_lat, shipping_lng)
  values (customer_id, trim(payment_reference), trim(payment_method), nullif(trim(notes), ''), rate,
    address, shipping_lat, shipping_lng)
  returning id into new_order_id;

  with requested as (
    select * from jsonb_to_recordset(items) as item(kind text, id uuid, qty integer)
  )
  insert into public.order_items (order_id, product_id, bird_id, name, unit_price_usd, qty, stock_reserved)
  select new_order_id, p.id, null, p.name, p.price_usd, r.qty, false
  from requested as r join public.products as p on p.id = r.id and p.active
  where coalesce(r.kind, 'product') = 'product' and r.qty > 0
  union all
  select new_order_id, null, b.id, b.breed, b.price_usd, r.qty, true
  from requested as r join public.birds_for_sale as b on b.id = r.id and b.active
  where r.kind = 'bird' and r.qty > 0;

  get diagnostics inserted_count = row_count;
  if inserted_count <> jsonb_array_length(items) then
    raise exception 'Hay artículos no disponibles o cantidades inválidas. Revisa tu carrito.' using errcode = '22023';
  end if;

  -- Agrupar repetidos y bloquear las aves en un orden estable.
  for bird in
    select b.id, b.breed, b.stock, r.qty
    from public.birds_for_sale as b
    join (
      select i.bird_id, sum(i.qty) as qty
      from public.order_items as i
      where i.order_id = new_order_id and i.stock_reserved
      group by i.bird_id
    ) as r on r.bird_id = b.id
    order by b.id
    for no key update of b
  loop
    update public.birds_for_sale
    set stock = stock - bird.qty
    where id = bird.id and stock >= bird.qty;
    if not found then
      raise exception 'Solo quedan % aves de %', bird.stock, bird.breed using errcode = 'P0001';
    end if;
  end loop;

  select sum(i.subtotal_usd) into amount
  from public.order_items as i where i.order_id = new_order_id;

  update public.orders set total_usd = amount, total_bs = round(amount * rate, 2)
  where id = new_order_id;

  return new_order_id;
end;
$$;

revoke execute on function public.create_order(jsonb, text, text, text, text, double precision, double precision) from public, anon, authenticated;
grant execute on function public.create_order(jsonb, text, text, text, text, double precision, double precision) to authenticated;
commit;
