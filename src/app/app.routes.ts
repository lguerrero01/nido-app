import type { Routes } from '@angular/router';

import { adminGuard, authGuard, memberGuard } from './core/guards';

export const routes: Routes = [
  { path: '', redirectTo: 'tienda', pathMatch: 'full' },
  // Público: vista previa de la tienda y portadas de la biblioteca
  { path: 'tienda', loadComponent: () => import('./pages/store/store.page').then((m) => m.StorePage) },
  { path: 'login', loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage) },
  { path: 'registro', loadComponent: () => import('./pages/register/register.page').then((m) => m.RegisterPage) },
  { path: 'nosotros', loadComponent: () => import('./pages/about/about.page').then((m) => m.AboutPage) },
  { path: 'biblioteca', loadComponent: () => import('./pages/library/library.page').then((m) => m.LibraryPage) },
  { path: 'biblioteca/:slug', loadComponent: () => import('./pages/library/library.page').then((m) => m.LibraryPage) },
  // Con sesión
  {
    path: 'membresia',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/membership/membership.page').then((m) => m.MembershipPage),
  },
  {
    path: 'carrito',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/cart/cart.page').then((m) => m.CartPage),
  },
  // Con membresía activa
  {
    path: 'articulo/:slug',
    canActivate: [memberGuard],
    loadComponent: () => import('./pages/article/article.page').then((m) => m.ArticlePage),
  },
  {
    path: 'herramientas',
    canActivate: [memberGuard],
    loadComponent: () => import('./pages/tools/tools.page').then((m) => m.ToolsPage),
  },
  {
    path: 'servicios/:type',
    canActivate: [memberGuard],
    loadComponent: () => import('./pages/services/services.page').then((m) => m.ServicesPage),
  },
  // Admin
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/admin/admin.page').then((m) => m.AdminPage),
  },
  { path: '**', redirectTo: 'tienda' },
];
