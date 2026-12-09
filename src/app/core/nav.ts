import { SERVICES } from './models';

export const SERVICE_LINKS = Object.entries(SERVICES).map(([type, { title, icon }]) => ({
  title,
  icon,
  url: '/servicios/' + type,
}));

export const COMMON_PAGES = {
  store: { title: 'Tienda', url: '/tienda', icon: 'storefront-outline' },
  buyback: { title: 'Compramos tu producto', url: '/compramos', icon: 'cash-outline' },
  community: { title: 'Comunidad', url: '/comunidad', icon: 'chatbubbles-outline' },
  announcements: { title: 'Novedades', url: '/novedades', icon: 'megaphone-outline' },
  library: { title: 'Biblioteca', url: '/biblioteca', icon: 'book-outline' },
  tools: { title: 'Herramientas', url: '/herramientas', icon: 'calculator-outline' },
  orders: { title: 'Mis pedidos', url: '/pedidos', icon: 'receipt-outline' },
  contact: { title: 'Contáctanos', url: '/contacto', icon: 'call-outline' },
} as const;
