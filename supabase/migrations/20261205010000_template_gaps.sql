begin;

alter table public.banners
  add column if not exists category public.product_categories,
  add column if not exists button_text text;

alter table public.products
  add column if not exists compare_at_usd numeric(12, 2)
    constraint products_compare_at_usd_check
    check (compare_at_usd <> 'NaN'::numeric and compare_at_usd > price_usd);

-- Solo metadatos de búsqueda de artículos publicados. El cuerpo conserva su política de acceso.
create or replace view public.library_article_previews
with (security_invoker = false, security_barrier = true) as
select id, section_id, slug, title, cover_image,
  concat_ws(' ', data->>'resumen', data->>'summary', data->>'etiquetas', data->>'tags',
    data->>'sintomas', data->>'síntomas', data->>'linea_genetica', data->>'categoria', data->>'variantes')
    as search_metadata
from public.library_articles
where published;

commit;
