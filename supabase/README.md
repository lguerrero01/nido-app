# Base de datos de Nido

Desde la raíz del repo, vincula el proyecto de Supabase y aplica la migración. Configura `SUPABASE_DB_URL` con la cadena de conexión de Postgres para el usuario `postgres` y carga los artículos con `psql`.

```powershell
supabase link --project-ref TU_PROJECT_REF
supabase db push
psql "$env:SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/seed.sql
```

Si cambian los JSON de `supabase/seed-data`, vuelve a generar `seed.sql` con `node supabase/scripts/build-seed.mjs` y ejecuta de nuevo el comando `psql`.

## Dar acceso de administrador

Una vez registrado el usuario, ejecuta esta consulta en el editor SQL de Supabase con un rol privilegiado. Sustituye el UUID por el del usuario en Authentication.

```sql
update public.profiles
set role = 'admin'
where id = '00000000-0000-0000-0000-000000000000'::uuid;
```
