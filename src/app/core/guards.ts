import { inject } from '@angular/core';
import type { CanActivateFn, UrlTree } from '@angular/router';
import { Router } from '@angular/router';

import { AuthService } from './auth.service';

/** Ir a login y volver a `next` después de ingresar. */
export const loginUrl = (next: string): UrlTree => inject(Router).createUrlTree(['/login'], { queryParams: { next } });

/** Requiere sesión iniciada. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  await auth.ready;
  return auth.isLoggedIn() || loginUrl(state.url);
};

/** Requiere membresía activa (o admin). Es solo UX: el acceso real lo controla RLS. */
export const memberGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.ready;
  if (!auth.isLoggedIn()) return loginUrl(state.url);
  return auth.hasFullAccess() || router.createUrlTree(['/membresia']);
};

export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  await auth.ready;
  return auth.isAdmin() || inject(Router).createUrlTree(['/']);
};
