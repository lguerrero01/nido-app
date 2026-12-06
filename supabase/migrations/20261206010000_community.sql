begin;

create table public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  bird_id uuid references public.birds_for_sale (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 1000),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(product_id, bird_id) = 1),
  unique nulls not distinct (user_id, product_id, bird_id)
);

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) <= 2000 and char_length(btrim(body)) >= 3),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) <= 1000 and char_length(btrim(body)) >= 1),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('review', 'post', 'comment')),
  target_id uuid not null,
  reason text check (char_length(reason) <= 300),
  created_at timestamptz not null default now(),
  resolved boolean not null default false,
  unique (user_id, target_type, target_id)
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 120 and char_length(btrim(title)) >= 3),
  body text not null check (char_length(body) <= 4000),
  image_url text,
  published boolean not null default true,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

-- Guardar solo las marcas de la última hora, incluso si se borra el contenido.
create table public.community_rate_limits (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  submissions timestamptz[] not null
);

create index reviews_product_idx on public.product_reviews (product_id, created_at desc);
create index reviews_bird_idx on public.product_reviews (bird_id, created_at desc);
create index community_posts_feed_idx on public.community_posts (created_at desc, id desc) where not hidden;
create index community_comments_post_idx on public.community_comments (post_id, created_at, id);
create index content_reports_pending_idx on public.content_reports (created_at desc) where not resolved;
create index content_reports_target_idx on public.content_reports (target_type, target_id) where not resolved;
create index orders_received_by_user_idx on public.orders (user_id) where status = 'recibido';

create trigger reviews_set_updated_at before update on public.product_reviews
for each row execute function public.set_updated_at();

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'product_reviews', 'community_posts', 'community_comments',
    'content_reports', 'announcements', 'community_rate_limits'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from public, anon, authenticated', table_name);
  end loop;

  foreach table_name in array array['product_reviews', 'community_posts', 'community_comments'] loop
    execute format('grant select on public.%I to anon, authenticated', table_name);
    execute format(
      'create policy moderation_read on public.%I for select to authenticated using ((select public.is_admin()))',
      table_name
    );
  end loop;
end;
$$;

create policy reviews_public on public.product_reviews for select to anon, authenticated using (not hidden);
create policy posts_public on public.community_posts for select to anon, authenticated using (not hidden);
create policy comments_public on public.community_comments for select to anon, authenticated
using (not hidden and exists (
  select 1 from public.community_posts as p where p.id = post_id and not p.hidden
));

grant insert (body) on public.community_posts to authenticated;
grant insert (post_id, body) on public.community_comments to authenticated;
create policy posts_insert_own on public.community_posts for insert to authenticated
with check (user_id = (select auth.uid()) and not hidden);
create policy comments_insert_own on public.community_comments for insert to authenticated
with check (user_id = (select auth.uid()) and not hidden and exists (
  select 1 from public.community_posts as p where p.id = post_id and not p.hidden
));

grant insert (target_type, target_id, reason), select on public.content_reports to authenticated;
create policy reports_insert_own on public.content_reports for insert to authenticated
with check (user_id = (select auth.uid()) and not resolved and (
  (target_type = 'review' and exists (
    select 1 from public.product_reviews as r where r.id = target_id and not r.hidden
  )) or (target_type = 'post' and exists (
    select 1 from public.community_posts as p where p.id = target_id and not p.hidden and p.user_id <> auth.uid()
  )) or (target_type = 'comment' and exists (
    select 1 from public.community_comments as c
    join public.community_posts as p on p.id = c.post_id
    where c.id = target_id and not c.hidden and not p.hidden and c.user_id <> auth.uid()
  ))
));
create policy reports_admin_read on public.content_reports for select to authenticated
using ((select public.is_admin()));

grant select on public.announcements to anon, authenticated;
grant insert (title, body, image_url, published, pinned),
  update (title, body, image_url, published, pinned), delete on public.announcements to authenticated;
create policy announcements_public on public.announcements for select to anon, authenticated using (published);
create policy announcements_admin on public.announcements for all to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));

create function public.can_review(p_product_id uuid, p_bird_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select num_nonnulls(p_product_id, p_bird_id) = 1 and exists (
    select 1 from public.orders as o
    join public.order_items as i on i.order_id = o.id
    where o.user_id = (select auth.uid()) and o.status = 'recibido'
      and (i.product_id = p_product_id or i.bird_id = p_bird_id)
  );
$$;

create function public.my_review(p_product_id uuid, p_bird_id uuid)
returns setof public.product_reviews language sql stable security definer set search_path = '' as $$
  select * from public.product_reviews
  where user_id = (select auth.uid()) and num_nonnulls(p_product_id, p_bird_id) = 1
    and (product_id = p_product_id or bird_id = p_bird_id);
$$;

create function public.upsert_review(p_product_id uuid, p_bird_id uuid, p_rating integer, p_comment text)
returns void language plpgsql security definer set search_path = '' as $$
begin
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

create function public.limit_community_submissions()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  submitted_at timestamptz := clock_timestamp();
  recent timestamptz[];
begin
  insert into public.community_rate_limits as limits (user_id, submissions)
  values (new.user_id, array[submitted_at])
  on conflict (user_id) do update set submissions = array(
    select submitted from unnest(limits.submissions) as entry(submitted)
    where submitted > submitted_at - interval '1 hour'
  ) || submitted_at
  returning submissions into recent;

  if cardinality(recent) > 10 then
    raise exception 'Puedes publicar hasta 10 publicaciones o comentarios por hora en total. Intenta más tarde.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger posts_rate_limit before insert on public.community_posts
for each row execute function public.limit_community_submissions();
create trigger comments_rate_limit before insert on public.community_comments
for each row execute function public.limit_community_submissions();

-- El parámetro solo selecciona una de estas tres tablas.
create function public.community_content_table(p_type text)
returns regclass language sql immutable set search_path = '' as $$
  select case p_type
    when 'review' then 'public.product_reviews'::regclass
    when 'post' then 'public.community_posts'::regclass
    when 'comment' then 'public.community_comments'::regclass
  end;
$$;

create function public.manage_community_content(p_type text, p_id uuid, p_action text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  target_table regclass := public.community_content_table(p_type);
  administrator boolean := public.is_admin();
  affected integer;
begin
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

create function public.resolve_content_report(p_report_id uuid, p_action text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  report public.content_reports;
begin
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

revoke execute on function public.can_review(uuid, uuid), public.my_review(uuid, uuid),
  public.upsert_review(uuid, uuid, integer, text), public.limit_community_submissions(),
  public.community_content_table(text), public.manage_community_content(text, uuid, text),
  public.resolve_content_report(uuid, text) from public, anon, authenticated;
grant execute on function public.can_review(uuid, uuid), public.my_review(uuid, uuid),
  public.upsert_review(uuid, uuid, integer, text), public.manage_community_content(text, uuid, text),
  public.resolve_content_report(uuid, text) to authenticated;

-- Las vistas públicas solo unen perfiles de autores con contenido visible.
-- Los nombres de usuario con formato de contacto se sustituyen por el nombre de pila.
create function public.community_display_name(username text, full_name text)
returns text language sql immutable set search_path = '' as $$
  select coalesce(
    case when btrim(username) ~ '^[[:alpha:]][[:alnum:]_.-]{0,39}$' then btrim(username) end,
    substring(ltrim(full_name) from '^[[:alpha:]][[:alpha:]''’-]*(?=[[:space:]]|$)'),
    'Usuario de Nido'
  );
$$;

revoke execute on function public.community_display_name(text, text) from public, anon, authenticated;
grant execute on function public.community_display_name(text, text) to anon, authenticated;

create view public.public_reviews with (security_barrier = true) as
select r.*, public.community_display_name(p.username, p.full_name) as author_name
from public.product_reviews as r join public.profiles as p on p.id = r.user_id
where not r.hidden;

create view public.public_community_posts with (security_barrier = true) as
select c.*, public.community_display_name(p.username, p.full_name) as author_name
from public.community_posts as c join public.profiles as p on p.id = c.user_id
where not c.hidden;

create view public.public_community_comments with (security_barrier = true) as
select c.*, public.community_display_name(p.username, p.full_name) as author_name
from public.community_comments as c
join public.community_posts as post on post.id = c.post_id
join public.profiles as p on p.id = c.user_id
where not c.hidden and not post.hidden;

create view public.review_stats with (security_invoker = true) as
select product_id, bird_id, round(avg(rating), 1) as average, count(*) as count
from public.product_reviews where not hidden group by product_id, bird_id;

create view public.community_moderation with (security_barrier = true) as
with content as (
  select id, user_id, 'review'::text as target_type, comment as body, rating, hidden, created_at
  from public.product_reviews
  union all
  select id, user_id, 'post', body, null, hidden, created_at from public.community_posts
  union all
  select id, user_id, 'comment', body, null, hidden, created_at from public.community_comments
)
select c.*, public.community_display_name(p.username, p.full_name) as author_name
from content as c join public.profiles as p on p.id = c.user_id
where (select public.is_admin());

create view public.pending_content_reports with (security_barrier = true) as
select r.id, r.target_type, r.target_id, r.reason, r.created_at,
  public.community_display_name(p.username, p.full_name) as reporter_name, c.body, c.rating,
  c.id is not null as target_exists
from public.content_reports as r
join public.profiles as p on p.id = r.user_id
left join public.community_moderation as c on c.id = r.target_id and c.target_type = r.target_type
where not r.resolved and (select public.is_admin());

revoke all on public.public_reviews, public.public_community_posts, public.public_community_comments,
  public.review_stats, public.community_moderation, public.pending_content_reports from public, anon, authenticated;
grant select on public.public_reviews, public.public_community_posts, public.public_community_comments,
  public.review_stats to anon, authenticated;
grant select on public.community_moderation, public.pending_content_reports to authenticated;

commit;
