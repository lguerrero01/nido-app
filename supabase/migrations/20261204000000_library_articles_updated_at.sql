-- Mantiene updated_at al editar un artículo, venga del panel o de cualquier otro lado.
create function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

create trigger library_articles_set_updated_at
before update on public.library_articles
for each row execute function public.set_updated_at();
