begin;

create function public.payment_reference_error(reference text, method text)
returns text language sql immutable set search_path = '' as $$
  select case
    when method = 'binance' then
      case when reference ~* '^([0-9]{8,25}|(0x)?[a-f0-9]{64})$' then null
        else 'Ingresa un ID de orden de 8 a 25 dígitos o un TxID hexadecimal de 64 caracteres.' end
    when method in ('pago_movil', 'transferencia') then
      case when reference ~ '^[0-9]{4,20}$' then null
        else 'La referencia solo lleva números (4 a 20 dígitos).' end
    else 'Selecciona un método de pago válido.'
  end
$$;

create function public.validate_subscription_payment_reference()
returns trigger language plpgsql set search_path = '' as $$
declare
  reference_error text;
begin
  if tg_op = 'UPDATE' then
    if not (new.payment_reference is distinct from old.payment_reference
      or new.payment_method is distinct from old.payment_method) then
      return new;
    end if;
  end if;

  if new.payment_reference is not null or new.payment_method is not null then
    reference_error := public.payment_reference_error(new.payment_reference, new.payment_method);
    if reference_error is not null then
      raise exception using message = reference_error, errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger validate_subscription_payment_reference
before insert or update of payment_reference, payment_method on public.subscriptions
for each row execute function public.validate_subscription_payment_reference();

alter policy subscription_insert_pending on public.subscriptions
  with check (
    user_id = (select auth.uid()) and status = 'pending'
    and starts_at is null and ends_at is null
    and public.payment_reference_error(payment_reference, payment_method) is null
  );

create function public.validate_order_payment_reference()
returns trigger language plpgsql set search_path = '' as $$
declare
  reference_error text;
begin
  if tg_op = 'UPDATE' then
    if not (new.payment_reference is distinct from old.payment_reference
      or new.payment_method is distinct from old.payment_method) then
      return new;
    end if;
  end if;

  if new.payment_reference is not null or new.payment_method is not null then
    reference_error := public.payment_reference_error(new.payment_reference, new.payment_method);
    if reference_error is not null then
      raise exception using message = reference_error, errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger validate_order_payment_reference
before insert or update of payment_reference, payment_method on public.orders
for each row execute function public.validate_order_payment_reference();

alter table public.orders
  add constraint orders_text_length check (
    char_length(notes) <= 2000
    and char_length(shipping_address) between 10 and 1000
  ) not valid;

create function public.validate_profile_phone()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if not (new.phone is distinct from old.phone) then
      return new;
    end if;
  end if;

  if new.phone !~ '^\+58(4(12|14|16|22|24|26)[0-9]{7}|2[0-9]{9})$' then
    raise exception 'Ingresa un teléfono válido, ej. 0414-1234567' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger validate_profile_phone
before insert or update of phone on public.profiles
for each row execute function public.validate_profile_phone();

alter table public.profiles
  add constraint profiles_rif_format check (rif ~ '^[VEJPG]-?[0-9]{6,9}(-?[0-9])?$') not valid,
  add constraint profiles_text_length check (
    char_length(username) between 1 and 120 and username ~ '[^[:space:]]'
    and char_length(full_name) between 1 and 120 and full_name ~ '[^[:space:]]'
    and char_length(company_name) between 1 and 120 and company_name ~ '[^[:space:]]'
    and char_length(address) between 1 and 1000 and address ~ '[^[:space:]]'
  ) not valid;

alter table public.service_requests
  add constraint service_requests_message_format check (
    char_length(message) between 1 and 2000 and message ~ '[^[:space:]]'
  ) not valid;

alter table public.products
  add constraint products_input_format check (
    char_length(name) between 1 and 120 and name ~ '[^[:space:]]'
    and char_length(brand) <= 120 and char_length(description) <= 2000
    and price_usd between 0.01 and 9999999999.99
    and compare_at_usd between 0.01 and 9999999999.99
  ) not valid;

create function public.valid_vaccine_names(names text[])
returns boolean language sql immutable set search_path = '' as $$
  select not exists (
    select 1 from unnest(names) as vaccine(name)
    where name is null or char_length(name) > 120 or name !~ '[^[:space:]]'
  )
$$;

alter table public.birds_for_sale
  add constraint birds_input_format check (
    char_length(breed) between 1 and 120 and breed ~ '[^[:space:]]'
    and char_length(description) <= 2000 and public.valid_vaccine_names(vaccines)
    and price_usd between 0.01 and 9999999999.99
  ) not valid;

alter table public.library_articles
  add constraint library_articles_input_format check (
    char_length(title) between 1 and 120 and title ~ '[^[:space:]]'
    and char_length(slug) <= 120 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and sort_order >= 0
  ) not valid;

alter table public.banners
  add constraint banners_input_format check (
    char_length(button_text) <= 120
    and char_length(link) <= 2048
    and link ~* '^https?://([^@/?#]+@)?(\[[0-9a-f:.]+\]|[^:@/?#[:space:]]+)(:[0-9]{1,5})?([/?#]|$)'
    and link !~ '[[:space:]]' and strpos(link, chr(92)) = 0
  ) not valid;

alter table public.exchange_rates
  add constraint exchange_rates_input_format check (
    char_length(source) between 1 and 120 and source ~ '[^[:space:]]'
    and usd_to_ves between 0 and 1000000000 and usd_to_ves > 0
    and usdt_rate between 0 and 1000000000 and usdt_rate > 0
  ) not valid;

create function public.validate_payment_method_input()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if not (new.label is distinct from old.label
      or new.instructions is distinct from old.instructions
      or new.sort is distinct from old.sort
      or new.details is distinct from old.details) then
      return new;
    end if;
  end if;

  if (
    char_length(new.label) between 1 and 120 and new.label ~ '[^[:space:]]'
    and char_length(new.instructions) <= 2000 and new.sort >= 0
    and char_length(new.details ->> 'bank') <= 120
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
  ) is false then
    raise exception 'Revisa los datos del método de pago.' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger validate_payment_method_input
before insert or update of label, instructions, sort, details on public.payment_methods
for each row execute function public.validate_payment_method_input();

alter table public.payment_methods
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
      else false
    end
  ) not valid;

-- Existing constraints cover the maximum lengths, star ratings and integer quantities.
alter table public.community_posts
  add constraint community_posts_nonblank check (
    char_length(regexp_replace(body, '^[[:space:]]+|[[:space:]]+$', '', 'g')) >= 3
  ) not valid;

alter table public.community_comments
  add constraint community_comments_nonblank check (body ~ '[^[:space:]]') not valid;

alter table public.announcements
  add constraint announcements_title_nonblank check (
    char_length(regexp_replace(title, '^[[:space:]]+|[[:space:]]+$', '', 'g')) >= 3
  ) not valid;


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
  reference_error text;
  address text := regexp_replace(shipping_address, '^[[:space:]]+|[[:space:]]+$', '', 'g');
begin
  if customer_id is null then
    raise exception 'Inicia sesión para confirmar el pedido.' using errcode = '42501';
  end if;

  reference_error := public.payment_reference_error(trim(payment_reference), trim(payment_method));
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

commit;
