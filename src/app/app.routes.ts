import type { Routes } from '@angular/router';

import { adminGuard, authGuard, memberGuard } from './core/guards';

export const routes: Routes = [
  { path: '', redirectTo: 'tienda', pathMatch: 'full' },
  // Público: vista previa de la tienda y portadas de la biblioteca
  { path: 'tienda', loadComponent: () => import('./pages/store/store.page').then((m) => m.StorePage) },
  { path: 'comunidad', loadComponent: () => import('./pages/community/community.page').then((m) => m.CommunityPage) },
  {
    path: 'comunidad/:id',
    loadComponent: () => import('./pages/community/community.page').then((m) => m.CommunityPage),
  },
  {
    path: 'novedades',
    loadComponent: () => import('./pages/community/announcements.page').then((m) => m.AnnouncementsPage),
  },
  { path: 'login', loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage) },
  { path: 'registro', loadComponent: () => import('./pages/register/register.page').then((m) => m.RegisterPage) },
  {
    path: 'recuperar',
    data: { bottomNav: false },
    loadComponent: () => import('./pages/password/forgot-password.page').then((m) => m.ForgotPasswordPage),
  },
  {
    path: 'nueva-clave',
    data: { bottomNav: false },
    loadComponent: () => import('./pages/password/reset-password.page').then((m) => m.ResetPasswordPage),
  },
  { path: 'nosotros', loadComponent: () => import('./pages/about/about.page').then((m) => m.AboutPage) },
  { path: 'contacto', loadComponent: () => import('./pages/contact/contact.page').then((m) => m.ContactPage) },
  { path: 'compramos', loadComponent: () => import('./pages/buyback/buyback.page').then((m) => m.BuybackPage) },
  { path: 'biblioteca', loadComponent: () => import('./pages/library/library.page').then((m) => m.LibraryPage) },
  { path: 'biblioteca/:slug', loadComponent: () => import('./pages/library/library.page').then((m) => m.LibraryPage) },
  // Con sesión
  {
    path: 'notificaciones',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/notifications/notifications.page').then((m) => m.NotificationsPage),
  },
  {
    path: 'perfil',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/profile.page').then((m) => m.ProfilePage),
  },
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
  {
    path: 'pedidos',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/orders/orders.page').then((m) => m.OrdersPage),
  },
  // Con membresía activa
  {
    path: 'articulo/:slug',
    canActivate: [memberGuard],
    loadComponent: () => import('./pages/article/article.page').then((m) => m.ArticlePage),
  },
  {
    path: 'herramientas/lotes/:id',
    canActivate: [memberGuard],
    loadComponent: () => import('./pages/tools/flock-detail.page').then((m) => m.FlockDetailPage),
  },
  {
    path: 'herramientas',
    canActivate: [memberGuard],
    loadComponent: () => import('./pages/tools/tools.page').then((m) => m.ToolsPage),
  },
  {
    path: 'servicios/solicitudes',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/services/my-requests.page').then((m) => m.MyRequestsPage),
  },
  {
    path: 'servicios/solicitudes/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/services/request-detail.page').then((m) => m.RequestDetailPage),
  },
  {
    path: 'servicios/:type',
    canActivate: [memberGuard],
    loadComponent: () => import('./pages/services/services.page').then((m) => m.ServicesPage),
  },
  // Admin
  {
    path: 'admin',
    data: { bottomNav: false },
    canActivate: [adminGuard],
    children: [
      { path: '', loadComponent: () => import('./pages/admin/admin.page').then((m) => m.AdminPage) },
      {
        path: 'lotes',
        loadComponent: () => import('./pages/admin/admin-flocks.page').then((m) => m.AdminFlocksPage),
      },
      {
        path: 'lotes/:id',
        data: { admin: true },
        loadComponent: () => import('./pages/tools/flock-detail.page').then((m) => m.FlockDetailPage),
      },
      {
        path: 'usuarios',
        loadComponent: () => import('./pages/admin/admin-users.page').then((m) => m.AdminUsersPage),
      },
      {
        path: 'comunicados',
        loadComponent: () => import('./pages/admin/admin-announcements.page').then((m) => m.AdminAnnouncementsPage),
      },
      {
        path: 'moderacion',
        loadComponent: () => import('./pages/admin/admin-moderation.page').then((m) => m.AdminModerationPage),
      },
      {
        path: 'pagos',
        loadComponent: () => import('./pages/admin/admin-payment-methods.page').then((m) => m.AdminPaymentMethodsPage),
      },
      {
        path: 'pedidos',
        loadComponent: () => import('./pages/admin/admin-orders.page').then((m) => m.AdminOrdersPage),
      },
      {
        path: 'compras',
        loadComponent: () => import('./pages/admin/admin-buyback.page').then((m) => m.AdminBuybackPage),
      },
      {
        path: 'membresias',
        loadComponent: () => import('./pages/admin/admin-memberships.page').then((m) => m.AdminMembershipsPage),
      },
      {
        path: 'solicitudes',
        loadComponent: () => import('./pages/admin/admin-requests.page').then((m) => m.AdminRequestsPage),
      },
      {
        path: 'solicitudes/:id',
        data: { admin: true },
        loadComponent: () => import('./pages/services/request-detail.page').then((m) => m.RequestDetailPage),
      },
      { path: 'tasa', loadComponent: () => import('./pages/admin/admin-rate.page').then((m) => m.AdminRatePage) },
      {
        path: 'productos',
        loadComponent: () => import('./pages/admin/admin-products.page').then((m) => m.AdminProductsPage),
      },
      {
        path: 'productos/:id',
        loadComponent: () => import('./pages/admin/admin-product-form.page').then((m) => m.AdminProductFormPage),
      },
      {
        path: 'aves',
        loadComponent: () => import('./pages/admin/admin-birds.page').then((m) => m.AdminBirdsPage),
      },
      {
        path: 'aves/:id',
        loadComponent: () => import('./pages/admin/admin-bird-form.page').then((m) => m.AdminBirdFormPage),
      },
      {
        path: 'banners',
        loadComponent: () => import('./pages/admin/admin-banners.page').then((m) => m.AdminBannersPage),
      },
      {
        path: 'biblioteca',
        loadComponent: () => import('./pages/admin/admin-library.page').then((m) => m.AdminLibraryPage),
      },
      {
        path: 'biblioteca/:id',
        loadComponent: () => import('./pages/admin/admin-article-form.page').then((m) => m.AdminArticleFormPage),
      },
    ],
  },
  {
    path: 'tienda/producto/:id',
    loadComponent: () => import('./pages/store/catalog-detail.page').then((m) => m.CatalogDetailPage),
  },
  {
    path: 'tienda/ave/:id',
    data: { bird: true },
    loadComponent: () => import('./pages/store/catalog-detail.page').then((m) => m.CatalogDetailPage),
  },
  { path: '**', redirectTo: 'tienda' },
];
