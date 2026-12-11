begin;

create table public.account_suspensions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  reason text check (char_length(reason) <= 500),
  suspended_at timestamptz not null default now(),
  suspended_by uuid references public.profiles (id) on delete set null
);

alter table public.account_suspensions enable row level security;
revoke all on public.account_suspensions from public, anon, authenticated;
grant select on public.account_suspensions to authenticated;

create policy account_suspensions_read on public.account_suspensions for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));

create function public.is_suspended()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.account_suspensions where user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_suspended() from public, anon, authenticated;
-- Las vistas públicas también consultan esta función. Sin sesión devuelve false.
grant execute on function public.is_suspended() to anon, authenticated, service_role;

-- Al habilitar RLS en una tabla nueva, añade esta misma política restrictiva en su migración.
do $$
declare
  table_name text;
begin
  for table_name in
    select relname from pg_catalog.pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and relrowsecurity
  loop
    execute format('drop policy if exists account_not_suspended on public.%I', table_name);
    execute format(
      'create policy account_not_suspended on public.%I as restrictive for all to authenticated
       using (not (select public.is_suspended())) with check (not (select public.is_suspended()))',
      table_name
    );
  end loop;
end;
$$;

drop policy if exists account_not_suspended on storage.objects;
create policy account_not_suspended on storage.objects as restrictive for all to authenticated
using (not (select public.is_suspended())) with check (not (select public.is_suspended()));

-- Estas vistas usan los permisos del propietario y necesitan su propio filtro.

create or replace view public.library_article_previews
with (security_invoker = false, security_barrier = true) as
select id, section_id, slug, title, cover_image,
  concat_ws(' ', data->>'resumen', data->>'summary', data->>'etiquetas', data->>'tags',
    data->>'sintomas', data->>'síntomas', data->>'linea_genetica', data->>'categoria', data->>'variantes')
    as search_metadata,
  nullif(left(btrim(regexp_replace(coalesce(nullif(btrim(data->>'resumen'), ''),
    nullif(btrim(data->>'summary'), ''), body, ''), '\s+', ' ', 'g')), 180), '') as excerpt
from public.library_articles
where published and not (select public.is_suspended());

create or replace view public.public_reviews with (security_barrier = true) as
select r.*, public.community_display_name(p.username, p.full_name, p.role = 'admin') as author_name,
  p.role = 'admin' as author_is_admin
from public.product_reviews as r join public.profiles as p on p.id = r.user_id
where not r.hidden and not (select public.is_suspended());

create or replace view public.public_community_posts with (security_barrier = true) as
select c.*, public.community_display_name(p.username, p.full_name, p.role = 'admin') as author_name,
  p.role = 'admin' as author_is_admin
from public.community_posts as c join public.profiles as p on p.id = c.user_id
where not c.hidden and not (select public.is_suspended());

create or replace view public.public_community_comments with (security_barrier = true) as
select c.*, public.community_display_name(p.username, p.full_name, p.role = 'admin') as author_name,
  p.role = 'admin' as author_is_admin
from public.community_comments as c
join public.community_posts as post on post.id = c.post_id
join public.profiles as p on p.id = c.user_id
where not c.hidden and not post.hidden and not (select public.is_suspended());

create or replace function public.has_active_membership()
returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  return exists (
    select 1 from public.profiles
    where id = auth.uid() and trial_ends_at > now()
  ) or exists (
    select 1 from public.subscriptions
    where user_id = auth.uid() and status = 'active' and starts_at <= now() and ends_at > now()
  );
end;
$$;

create or replace function public.has_full_access()
returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  return public.is_admin() or public.has_active_membership();
end;
$$;

create or replace function public.can_review(p_product_id uuid, p_bird_id uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  return num_nonnulls(p_product_id, p_bird_id) = 1 and exists (
    select 1 from public.orders as o
    join public.order_items as i on i.order_id = o.id
    where o.user_id = (select auth.uid()) and o.status = 'recibido'
      and (i.product_id = p_product_id or i.bird_id = p_bird_id)
  );
end;
$$;

create or replace function public.my_review(p_product_id uuid, p_bird_id uuid)
returns setof public.product_reviews language plpgsql stable security definer set search_path = '' as $$
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  return query select * from public.product_reviews
  where user_id = (select auth.uid()) and num_nonnulls(p_product_id, p_bird_id) = 1
    and (product_id = p_product_id or bird_id = p_bird_id);
end;
$$;

create or replace function public.upsert_review(p_product_id uuid, p_bird_id uuid, p_rating integer, p_comment text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  if not public.can_review(p_product_id, p_bird_id) then
    raise exception 'Solo pueden opinar quienes recibieron este producto.' using errcode = '42501';
  end if;
  if p_rating is null or p_rating not between 1 and 5 or char_length(p_comment) > 1000 then
    raise exception 'Elige de 1 a 5 estrellas y escribe hasta 1000 caracteres.' using errcode = '22023';
  end if;

  insert into public.product_reviews (user_id, product_id, bird_id, rating, comment)
  values (auth.uid(), p_product_id, p_bird_id, p_rating, nullif(btrim(p_comment), ''))
  on conflict (user_id, product_id, bird_id) do update
  set rating = excluded.rating, comment = excluded.comment;
end;
$$;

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
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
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

create or replace function public.confirm_order_received(p_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  update public.orders
  set status = 'recibido', received_at = now()
  where id = p_order_id and user_id = (select auth.uid()) and status = 'entregado';

  if not found then
    raise exception 'Solo puedes confirmar la recepción de un pedido tuyo que esté entregado.'
      using errcode = '42501';
  end if;
end;
$$;

create or replace function public.set_subscription_cancellation(cancel_at_end boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  if uid is null or cancel_at_end is null then
    raise exception 'Solicitud no válida.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('subscription:' || uid::text, 0));
  if not exists (
    select 1 from public.subscriptions
    where user_id = uid and status = 'active' and starts_at <= now() and ends_at > now()
  ) then
    raise exception 'No tienes una membresía activa.' using errcode = 'P0002';
  end if;

  -- Los períodos ya pagados conservan su vigencia.
  update public.subscriptions
  set cancel_at_period_end = cancel_at_end,
      canceled_at = case when cancel_at_end then coalesce(canceled_at, now()) end
  where id = (
    select id from public.subscriptions
    where user_id = uid and status = 'active' and ends_at > now()
    order by ends_at desc, id desc limit 1
  );
end;
$$;

create or replace function public.manage_community_content(p_type text, p_id uuid, p_action text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  target_table regclass := public.community_content_table(p_type);
  administrator boolean := public.is_admin();
  affected integer;
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  if target_table is null or p_action is null or p_action not in ('hide', 'show', 'delete') then
    raise exception 'La acción o el tipo de contenido no es válido.' using errcode = '22023';
  end if;
  if auth.uid() is null or (p_action <> 'delete' and not administrator) then
    raise exception 'No tienes permiso para moderar este contenido.' using errcode = '42501';
  end if;

  if p_action = 'delete' then
    execute format('delete from %s where id = $1 and ($2 or user_id = $3)', target_table)
      using p_id, administrator, auth.uid();
  else
    execute format('update %s set hidden = $2 where id = $1', target_table)
      using p_id, p_action = 'hide';
  end if;
  get diagnostics affected = row_count;
  if affected = 0 then
    raise exception 'El contenido no está disponible o no tienes permiso para modificarlo.' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.resolve_content_report(p_report_id uuid, p_action text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  report public.content_reports;
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  if not public.is_admin() then
    raise exception 'Solo un administrador puede resolver reportes.' using errcode = '42501';
  end if;
  if p_action is null or p_action not in ('hide', 'delete', 'dismiss') then
    raise exception 'La acción para el reporte no es válida.' using errcode = '22023';
  end if;

  select * into report from public.content_reports
  where id = p_report_id and not resolved for update;
  if not found then
    raise exception 'El reporte ya no está pendiente.' using errcode = 'P0002';
  end if;
  if p_action <> 'dismiss' then
    perform public.manage_community_content(report.target_type, report.target_id, p_action);
  end if;
  update public.content_reports set resolved = true where id = p_report_id;
end;
$$;

create or replace function public.activate_subscription(subscription_id uuid)
returns void language plpgsql set search_path = '' as $$
declare
  uid uuid;
  previous public.subscriptions;
  start_at timestamptz;
begin
  if public.is_suspended() then raise exception 'Cuenta suspendida'; end if;
  if not public.is_admin() then
    raise exception 'Solo un administrador puede activar membresías' using errcode = '42501';
  end if;

  select user_id into uid from public.subscriptions where id = subscription_id and status = 'pending';
  if not found then
    raise exception 'La membresía no existe o no está pendiente' using errcode = 'P0002';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('subscription:' || uid::text, 0));

  select * into previous from public.subscriptions
  where user_id = uid and status = 'active' and ends_at > now()
  order by ends_at desc, id desc limit 1;
  start_at := coalesce(previous.ends_at, now());

  update public.subscriptions as s
  set status = 'active', starts_at = start_at, ends_at = start_at + make_interval(days => p.duration_days),
      cancel_at_period_end = coalesce(previous.cancel_at_period_end, false), canceled_at = previous.canceled_at
  from public.membership_plans as p
  where s.id = subscription_id and s.status = 'pending' and p.id = s.plan_id;
  if not found then
    raise exception 'La membresía no existe o no está pendiente' using errcode = 'P0002';
  end if;

  if previous.cancel_at_period_end then
    update public.subscriptions set cancel_at_period_end = false, canceled_at = null where id = previous.id;
  end if;
end;
$$;

create function public.admin_list_users()
returns table (
  id uuid, email text, username text, full_name text, company_name text, phone text,
  role public.user_role, created_at timestamptz, last_sign_in_at timestamptz,
  suspended_at timestamptz, suspended_reason text, membership_status text, membership_ends_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede consultar las cuentas' using errcode = '42501';
  end if;

  return query
  select u.id, u.email::text, p.username, p.full_name, p.company_name, p.phone,
    p.role, u.created_at, u.last_sign_in_at, suspension.suspended_at, suspension.reason,
    case
      when s.active_until is not null then 'activa'
      when p.trial_ends_at > now() then 'prueba'
      when greatest(s.expired_at, p.trial_ends_at) <= now() then 'vencida'
      else 'ninguna'
    end,
    coalesce(s.active_until, greatest(s.expired_at, p.trial_ends_at))
  from auth.users as u
  left join public.profiles as p on p.id = u.id
  left join public.account_suspensions as suspension on suspension.user_id = u.id
  left join lateral (
    select max(sub.ends_at) filter (where sub.status = 'active' and sub.starts_at <= now()
      and sub.ends_at > now()) as active_until,
      max(sub.ends_at) filter (where sub.status in ('active', 'expired') and sub.ends_at <= now()) as expired_at
    from public.subscriptions as sub where sub.user_id = u.id
  ) as s on true
  order by u.created_at desc, u.id;
end;
$$;

create function public.admin_set_suspended(p_user_id uuid, p_suspended boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede cambiar la suspensión' using errcode = '42501';
  end if;
  if p_suspended is null then
    raise exception 'Indica si la cuenta debe quedar suspendida' using errcode = '22023';
  end if;
  if p_suspended and (p_user_id = auth.uid()
      or exists (select 1 from public.profiles where id = p_user_id and role = 'admin')) then
    raise exception 'No puedes suspender una cuenta de administrador' using errcode = '42501';
  end if;

  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'No se encontró la cuenta';
  end if;

  if p_suspended then
    insert into public.profiles (id) values (p_user_id) on conflict (id) do nothing;

    insert into public.account_suspensions (user_id, reason, suspended_by)
    values (p_user_id, nullif(btrim(p_reason), ''), auth.uid())
    on conflict (user_id) do update
    set reason = excluded.reason, suspended_by = excluded.suspended_by;
  else
    delete from public.account_suspensions where user_id = p_user_id;
  end if;
end;
$$;

revoke execute on function public.admin_list_users(), public.admin_set_suspended(uuid, boolean, text)
from public, anon, authenticated;
grant execute on function public.admin_list_users(), public.admin_set_suspended(uuid, boolean, text)
to authenticated;

commit;
