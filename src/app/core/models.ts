export type UserRole = 'regular' | 'socio' | 'admin';

export interface Profile {
  id: string;
  role: UserRole;
  username: string | null;
  full_name: string | null;
  company_name: string | null;
  rif: string | null;
  phone: string | null;
  address: string | null;
}

export const PRODUCT_CATEGORIES = [
  'aves',
  'alimentos',
  'complementos',
  'vacunas',
  'medicina',
  'limpieza',
  'equipos',
  'otros',
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export interface Product {
  id: string;
  category: ProductCategory;
  name: string;
  brand: string | null;
  price_usd: number; // incluye envío
  description: string | null;
  images: string[];
  is_offer: boolean;
  is_recommended: boolean;
}

export interface BirdForSale {
  id: string;
  breed: string;
  age_weeks: number;
  vaccines: string[];
  price_usd: number;
  description: string | null;
  images: string[];
}

export interface Banner {
  id: string;
  image_url: string;
  link: string | null;
}

export interface MembershipPlan {
  id: string;
  code: 'mensual' | 'anual';
  name: string;
  price_usd: number;
  duration_days: number;
}

export interface LibrarySection {
  id: string;
  slug: string;
  name: string;
  parent_id: string | null;
  sort_order: number;
}

export interface LibraryArticlePreview {
  id: string;
  section_id: string;
  slug: string;
  title: string;
  cover_image: string | null;
}

export interface LibraryArticle extends LibraryArticlePreview {
  images: string[];
  body: string | null;
  data: Record<string, unknown> | null;
}

export type ServiceType = 'asesoria' | 'visita' | 'despacho' | 'veterinaria';
/** Tipos de service_requests en la base. 'vacunacion' no tiene página propia. */
export type ServiceRequestType = ServiceType | 'vacunacion';

/** Servicios que se solicitan desde /servicios/:type. El menú se arma con esta lista. */
export const SERVICES: Record<ServiceType, { title: string; intro: string; icon: string }> = {
  asesoria: {
    title: 'Asesoría',
    intro: 'Cuéntanos tu caso y un especialista te contactará.',
    icon: 'chatbubbles-outline',
  },
  visita: {
    title: 'Visitas y vacunación',
    intro: 'Agenda una visita técnica o una jornada de vacunación en tu granja.',
    icon: 'people-outline',
  },
  despacho: { title: 'Despachos', intro: 'Consulta zonas y tiempos de despacho de tu pedido.', icon: 'car-outline' },
  veterinaria: { title: 'Veterinaria', intro: 'Consulta con un veterinario avícola.', icon: 'medkit-outline' },
};

export const serviceTitle = (type: ServiceRequestType): string =>
  type === 'vacunacion' ? 'Vacunación' : SERVICES[type].title;

/** Búsqueda de productos por nombre o marca. `query` ya en minúsculas. */
export const matchesProduct = (p: Product, query: string): boolean =>
  `${p.name} ${p.brand ?? ''}`.toLowerCase().includes(query);

// Panel de administración

export type SubscriptionStatus = 'pending' | 'active' | 'expired' | 'cancelled';
export type RequestStatus = 'pending' | 'in_progress' | 'done';

export type Customer = Pick<Profile, 'full_name' | 'username' | 'company_name' | 'phone'>;

export const customerName = (u: Customer): string => u.company_name || u.full_name || u.username || 'Sin nombre';

export interface AdminSubscription {
  id: string;
  status: SubscriptionStatus;
  payment_reference: string | null;
  amount_usd: number;
  created_at: string;
  ends_at: string | null;
  plan: Pick<MembershipPlan, 'name'>;
  user: Customer;
}

export interface AdminServiceRequest {
  id: string;
  type: ServiceRequestType;
  message: string;
  status: RequestStatus;
  created_at: string;
  user: Customer;
}

export interface ExchangeRate {
  id: string;
  rate_date: string;
  usd_to_ves: number;
  source: string;
}
