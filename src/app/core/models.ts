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
  trial_ends_at: string | null;
}

export interface AdminUser extends Pick<Profile, 'id' | 'username' | 'full_name' | 'company_name' | 'phone'> {
  suspended_at: string | null;
  suspended_reason: string | null;
  email: string | null;
  role: UserRole | null;
  created_at: string;
  last_sign_in_at: string | null;
  membership_status: 'activa' | 'prueba' | 'vencida' | 'ninguna';
  membership_ends_at: string | null;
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
  compare_at_usd?: number | null;
  description: string | null;
  images: string[];
  is_offer: boolean;
  is_recommended: boolean;
}

export const BIRD_VACCINES: readonly string[] = [
  'Marek',
  'Newcastle',
  'Gumboro',
  'Bronquitis infecciosa',
  'Viruela aviar',
  'Coriza infecciosa',
  'Laringotraqueítis',
  'Encefalomielitis aviar',
  'Salmonella',
  'Micoplasma',
];

export interface BirdForSale {
  id: string;
  breed: string;
  age_weeks: number;
  vaccines: string[];
  stock: number;
  price_usd: number;
  description: string | null;
  images: string[];
}

export interface Banner {
  id: string;
  image_url: string;
  link: string | null;
  category?: ProductCategory | null;
  button_text?: string | null;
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
  sort_order: number;
  search_metadata?: string | null;
  excerpt?: string | null;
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

export const CUSTOMER_COLUMNS = 'user:profiles(full_name, username, company_name, phone)';
export const customerName = (u: Customer): string => u.company_name || u.full_name || u.username || 'Sin nombre';

export interface MembershipPeriod {
  id: string;
  status: SubscriptionStatus;
  starts_at: string | null;
  ends_at: string | null;
  cancel_at_period_end: boolean;
  plan: Pick<MembershipPlan, 'name'>;
}

export interface AdminSubscription extends MembershipPeriod {
  payment_reference: string | null;
  payment_method: string | null;
  amount_usd: number;
  created_at: string;
  user: Customer;
}

export interface ServiceRequest {
  id: string;
  type: ServiceRequestType;
  message: string;
  status: RequestStatus;
  created_at: string;
}

export interface AdminServiceRequest extends ServiceRequest {
  user: Customer;
}

export interface ServiceRequestReply {
  id: string;
  author_is_admin: boolean;
  body: string;
  created_at: string;
}

export interface ExchangeRate {
  id: string;
  rate_date: string;
  usd_to_ves: number;
  usdt_rate: number | null;
  source: string;
}

export type AdminBird = BirdForSale & { active: boolean };
export type BirdInput = Omit<AdminBird, 'id'>;

export type AdminBanner = Banner & { active: boolean; sort_order: number };
export type BannerInput = Omit<AdminBanner, 'id'>;

export type AdminArticle = Omit<LibraryArticle, 'data' | 'body'> & {
  body: string;
  sort_order: number;
  published: boolean;
};
export type ArticleInput = Omit<AdminArticle, 'id'>;

export function foldCaseAndAccents(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

export function slugify(text: string): string {
  return foldCaseAndAccents(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function librarySectionOptions(sections: LibrarySection[]): { id: string; label: string }[] {
  const options: { id: string; label: string }[] = [];
  const visit = (parentId: string | null, prefix: string): void => {
    for (const section of sections.filter((item) => item.parent_id === parentId)) {
      const label = prefix ? `${prefix} › ${section.name}` : section.name;
      options.push({ id: section.id, label });
      visit(section.id, label);
    }
  };
  visit(null, '');
  return options;
}
