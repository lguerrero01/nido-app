begin;

alter table public.payment_methods
  drop constraint payment_methods_kind_check,
  add constraint payment_methods_kind_check
    check (kind in ('pago_movil', 'transferencia', 'binance', 'efectivo'));

alter table public.payment_methods
  drop constraint payment_methods_active_details,
  add constraint payment_methods_active_details check (
    not active or case kind
      when 'pago_movil' then coalesce(details ->> 'bank', '') ~ '[^[:space:]]'
        and details ->> 'document' is not null and details ->> 'phone' is not null
      when 'transferencia' then coalesce(details ->> 'bank', '') ~ '[^[:space:]]'
        and details ->> 'document' is not null and details ->> 'account' is not null
      when 'binance' then
        (coalesce(details ->> 'address', '') ~ '[^[:space:]]') =
          (coalesce(details ->> 'network', '') ~ '[^[:space:]]')
        and (coalesce(details ->> 'pay_id', '') ~ '[^[:space:]]'
          or details ->> 'email' is not null or details ->> 'address' is not null)
      when 'efectivo' then true
      else false
    end
  ) not valid;

alter table public.orders
  add column buyer_paid_at timestamptz,
  add column payment_received_at timestamptz,
  add column payment_received_by uuid references auth.users,
  add constraint orders_cash_payment_confirmed check (
    payment_method is distinct from 'efectivo'
    or status in ('pendiente', 'cancelado')
    or (buyer_paid_at is not null and payment_received_at is not null and payment_received_by is not null)
  );

create or replace function public.payment_reference_error(reference text, method text)
returns text language sql immutable set search_path = '' as $$
  select case
    when method = 'efectivo' then
      case when nullif(trim(reference), '') is null then null
        else 'El pago en efectivo no lleva referencia.' end
    when method = 'binance' then
      case when reference ~* '^([0-9]{8,25}|(0x)?[a-f0-9]{64})$' then null
        else 'Ingresa un ID de orden de 8 a 25 dígitos o un TxID hexadecimal de 64 caracteres.' end
    when method in ('pago_movil', 'transferencia') then
      case when reference ~ '^[0-9]{4,20}$' then null
        else 'La referencia solo lleva números (4 a 20 dígitos).' end
    else 'Selecciona un método de pago válido.'
  end
$$;

alter policy subscription_insert_pending on public.subscriptions
with check (
  user_id = (select auth.uid()) and status = 'pending'
  and starts_at is null and ends_at is null
  and not cancel_at_period_end and canceled_at is null
  and payment_method <> 'efectivo'
  and public.payment_reference_error(payment_reference, payment_method) is null
);

create or replace function public.validate_payment_method_input()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if not (new.label is distinct from old.label
      or new.instructions is distinct from old.instructions
      or new.sort is distinct from old.sort
      or new.details is distinct from old.details
      or new.kind is distinct from old.kind) then
      return new;
    end if;
  end if;

  if (
    char_length(new.label) between 1 and 120 and new.label ~ '[^[:space:]]'
    and char_length(new.instructions) <= 2000 and new.sort >= 0
    and (new.kind = 'efectivo' or (
      char_length(new.details ->> 'bank') <= 120
      and char_length(new.details ->> 'holder') <= 120
      and char_length(new.details ->> 'pay_id') <= 120
      and char_length(new.details ->> 'network') <= 120
      and (new.details ->> 'phone') ~ '^\+58(4(12|14|16|22|24|26)[0-9]{7}|2[0-9]{9})$'
      and (new.details ->> 'document') ~ '^([VEJPG]-?)?[0-9]{6,9}(-?[0-9])?$'
      and (new.details ->> 'account') ~ '^[0-9]{20}$'
      and char_length(new.details ->> 'email') <= 254
      and (new.details ->> 'email') ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
      and char_length(new.details ->> 'address') <= 254
      and (new.details ->> 'address') ~ '^[^[:space:]]+$'
    ))
  ) is false then
    raise exception 'Revisa los datos del método de pago.' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger validate_payment_method_input on public.payment_methods;
create trigger validate_payment_method_input
before insert or update of kind, label, instructions, sort, details on public.payment_methods
for each row execute function public.validate_payment_method_input();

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
  method text := trim(payment_method);
  reference text := case when method = 'efectivo' then null else trim(payment_reference) end;
  reference_error text;
  address text := regexp_replace(shipping_address, '^[[:space:]]+|[[:space:]]+$', '', 'g');
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  if customer_id is null then
    raise exception 'Inicia sesión para confirmar el pedido.' using errcode = '42501';
  end if;

  reference_error := public.payment_reference_error(reference, method);
  if reference_error is not null then
    raise exception using message = reference_error, errcode = '22023';
  end if;

  if char_length(trim(notes)) > 2000 then
    raise exception 'Ingresa como máximo 2000 caracteres en las notas.' using errcode = '22023';
  end if;

  if jsonb_typeof(items) is distinct from 'array' then
    raise exception 'Agrega artículos al carrito.' using errcode = '22023';
  end if;
  if jsonb_array_length(items) = 0 then
    raise exception 'Agrega artículos al carrito.' using errcode = '22023';
  end if;

  if exists (
    select 1 from jsonb_array_elements(items) as requested(item)
    where case
      when jsonb_typeof(item -> 'qty') = 'number'
        and (item ->> 'qty') ~ '^[1-9][0-9]{0,9}$'
      then (item ->> 'qty')::bigint > 2147483647
      else true
    end
  ) then
    raise exception 'Ingresa cantidades enteras mayores que cero.' using errcode = '22023';
  end if;

  if char_length(address) > 1000 then
    raise exception 'Ingresa como máximo 1000 caracteres en la dirección.' using errcode = '22023';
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
  values (customer_id, reference, method, nullif(trim(notes), ''), rate,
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

create function public.mark_order_paid(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;

  update public.orders
  set buyer_paid_at = now()
  where id = p_order_id and user_id = (select auth.uid())
    and payment_method = 'efectivo' and status = 'pendiente' and buyer_paid_at is null;

  if not found then
    raise exception 'Solo puedes marcar el pago de un pedido tuyo en efectivo que esté pendiente.'
      using errcode = '42501';
  end if;
end;
$$;

create function public.confirm_cash_payment(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  if not public.is_admin() then
    raise exception 'Solo un administrador puede confirmar un pago en efectivo.' using errcode = '42501';
  end if;

  update public.orders
  set payment_received_at = now(), payment_received_by = auth.uid(), status = 'pagado'
  where id = p_order_id and payment_method = 'efectivo' and status = 'pendiente'
    and buyer_paid_at is not null;

  if not found then
    raise exception 'El pedido debe estar pendiente y el cliente debe haber marcado el pago.'
      using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.mark_order_paid(uuid), public.confirm_cash_payment(uuid) from public, anon;
grant execute on function public.mark_order_paid(uuid), public.confirm_cash_payment(uuid) to authenticated;

create or replace view public.library_article_previews
with (security_invoker = false, security_barrier = true) as
select id, section_id, slug, title, cover_image,
  concat_ws(' ', data->>'resumen', data->>'summary', data->>'etiquetas', data->>'tags',
    data->>'sintomas', data->>'síntomas', data->>'linea_genetica', data->>'categoria', data->>'variantes')
    as search_metadata,
  nullif(left(btrim(regexp_replace(coalesce(nullif(btrim(data->>'resumen'), ''),
    nullif(btrim(data->>'summary'), ''), body, ''), '\s+', ' ', 'g')), 180), '') as excerpt,
  sort_order
from public.library_articles
where published and not (select public.is_suspended());

commit;
