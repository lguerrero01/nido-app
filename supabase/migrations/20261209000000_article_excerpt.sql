begin;

-- El extracto es público a propósito porque se muestra en el inicio.
create or replace view public.library_article_previews
with (security_invoker = false, security_barrier = true) as
select id, section_id, slug, title, cover_image,
  concat_ws(' ', data->>'resumen', data->>'summary', data->>'etiquetas', data->>'tags',
    data->>'sintomas', data->>'síntomas', data->>'linea_genetica', data->>'categoria', data->>'variantes')
    as search_metadata,
  nullif(left(btrim(regexp_replace(coalesce(nullif(btrim(data->>'resumen'), ''),
    nullif(btrim(data->>'summary'), ''), body, ''), '\s+', ' ', 'g')), 180), '') as excerpt
from public.library_articles
where published;

commit;
