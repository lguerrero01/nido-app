# Nido · El ecosistema del avicultor

App web + móvil (Android/iOS) con **Angular 22 + Ionic 9 + Capacitor 9** y **Supabase** como backend.

## Requisitos

- **Node ≥ 24.15** (Angular 22 y Capacitor 9 lo exigen). Con nvm: `nvm install 24` y `nvm use 24`.
- Proyecto en [Supabase](https://supabase.com) y Supabase CLI (opcional, para migraciones).
- Android Studio / Xcode para compilar las apps nativas.

## Puesta en marcha

1. `npm install`
2. Base de datos: ver [supabase/README.md](supabase/README.md) (migración + carga de la biblioteca).
3. Copiar URL y anon key del proyecto (Settings > API) en `src/environments/environment.ts` y `environment.prod.ts`.
4. `npm start` → http://localhost:4200

## Web (dominio)

`npm run build` genera `www/`. Subir esa carpeta al hosting, con fallback de rutas a `index.html` (SPA).

## App móvil (Capacitor)

```bash
npm run build
npx cap add android      # una vez (o ios)
npx cap sync
npx cap open android
```

## Estructura

```
src/app/
  core/       supabase, auth (roles + membresía), carrito, catálogo, guards, modelos
  shared/     toolbar común (menú, volver, carrito)
  pages/      tienda, login, registro, membresía, carrito, biblioteca, artículo,
              herramientas (3 calculadoras), servicios, nosotros, admin
supabase/     migración SQL (tablas + RLS + storage), seed de la biblioteca y script generador
design-system/nido/MASTER.md   design system (UI UX Pro Max) con la paleta oficial
```

## Reglas de acceso

| Quién | Ve |
|---|---|
| Visitante | Tienda completa (sin comprar), tasa del día, portadas y títulos de la biblioteca |
| Registrado sin membresía | Lo anterior + carrito y pago de membresía |
| Con membresía (10 USD/mes o 100 USD/año) | Todo: biblioteca completa, herramientas, asesoría, visitas, despachos, veterinaria |
| Admin | Todo + administración |

La membresía queda registrada en `subscriptions` (plan, monto, referencia, fechas). El pago se carga como
referencia y el admin lo activa.

## Pendiente

- Pasarela de pago (membresía y checkout del carrito).
- Panel de administración (por ahora se usa el Table Editor de Supabase).
- Texto de "Nosotros", contenido de enfermedades, vacunas, tips, etc. (lo carga el admin).
- Logo definitivo (`src/assets/logo.svg` es provisorio) e íconos/splash de la app.
