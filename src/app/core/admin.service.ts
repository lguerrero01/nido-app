import { inject, Injectable } from '@angular/core';

import type {
  AdminArticle,
  AdminBanner,
  AdminBird,
  AdminServiceRequest,
  ArticleInput,
  BannerInput,
  BirdInput,
  AdminSubscription,
  AdminUser,
  ExchangeRate,
  Product,
  RequestStatus,
  SubscriptionStatus,
} from './models';
import { CUSTOMER_COLUMNS } from './models';
import { SupabaseService } from './supabase.service';

export type AdminProduct = Product & { active: boolean };
export type ProductInput = Omit<AdminProduct, 'id'>;

const PRODUCT_COLUMNS = 'id, category, name, brand, price_usd, description, images, is_offer, is_recommended, active';
const BIRD_COLUMNS = 'id, breed, age_weeks, vaccines, stock, price_usd, description, images, active';
const ARTICLE_COLUMNS = 'id, section_id, slug, title, cover_image, images, body, sort_order, published';

/** Lecturas y escrituras del panel de administración. RLS (admin_all) da el acceso. */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly db = inject(SupabaseService).client;

  async pendingCounts(signal: AbortSignal): Promise<Partial<Record<string, number>>> {
    const options = { count: 'exact', head: true } as const;
    const queries = [
      ['pedidos', this.db.from('orders').select('id', options).eq('status', 'pendiente')],
      ['membresias', this.db.from('subscriptions').select('id', options).eq('status', 'pending')],
      ['solicitudes', this.db.from('service_requests').select('id', options).eq('status', 'pending')],
      ['compras', this.db.from('buyback_offers').select('id', options).eq('status', 'nuevo')],
      ['moderacion', this.db.from('pending_content_reports').select('id', options)],
    ] as const;

    const counts: Partial<Record<string, number>> = {};
    await Promise.allSettled(
      queries.map(async ([path, query]) => {
        const { count, error } = await query.abortSignal(signal);
        if (!error && count !== null) counts[path] = count;
      }),
    );
    return counts;
  }

  async users(): Promise<AdminUser[]> {
    const users: AdminUser[] = [];
    // PostgREST limita la cantidad de filas por respuesta.
    const pageSize = 500;
    while (true) {
      const { data } = await this.db
        .rpc('admin_list_users')
        .order('created_at', { ascending: false })
        .order('id')
        .range(users.length, users.length + pageSize - 1)
        .throwOnError();
      if (data.length === 0) return users;
      users.push(...data);
    }
  }

  async setSuspended(id: string, suspended: boolean, reason: string | null): Promise<void> {
    await this.db
      .rpc('admin_set_suspended', { p_user_id: id, p_suspended: suspended, p_reason: reason })
      .throwOnError();
  }

  async subscriptions(status: SubscriptionStatus): Promise<AdminSubscription[]> {
    const { data } = await this.db
      .from('subscriptions')
      .select(
        `id, status, payment_reference, payment_method, amount_usd, created_at, starts_at, ends_at, cancel_at_period_end, plan:membership_plans(name), ${CUSTOMER_COLUMNS}`,
      )
      .eq('status', status)
      .order('created_at', { ascending: false })
      .limit(100)
      .throwOnError();
    return data as unknown as AdminSubscription[];
  }

  async activateSubscription(id: string): Promise<void> {
    await this.db.rpc('activate_subscription', { subscription_id: id }).throwOnError();
  }

  async rejectSubscription(id: string): Promise<void> {
    await this.db
      .from('subscriptions')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .eq('status', 'pending')
      .throwOnError();
  }

  async serviceRequests(status: RequestStatus): Promise<AdminServiceRequest[]> {
    const { data } = await this.db
      .from('service_requests')
      .select(`id, type, message, status, created_at, ${CUSTOMER_COLUMNS}`)
      .eq('status', status)
      .order('created_at', { ascending: false })
      .limit(100)
      .throwOnError();
    return data as unknown as AdminServiceRequest[];
  }

  async setRequestStatus(id: string, fromStatus: RequestStatus, status: RequestStatus): Promise<void> {
    await this.db
      .from('service_requests')
      .update({ status })
      .eq('id', id)
      .eq('status', fromStatus)
      .select('id')
      .single()
      .throwOnError();
  }

  async rates(): Promise<ExchangeRate[]> {
    const { data } = await this.db
      .from('exchange_rates')
      .select('id, rate_date, usd_to_ves, usdt_rate, source')
      .order('rate_date', { ascending: false })
      .limit(30)
      .throwOnError();
    return data;
  }

  /** Una tasa por día: si ya hay una para esa fecha, se reemplaza. */
  async saveRate(rate: Omit<ExchangeRate, 'id'>): Promise<void> {
    await this.db.from('exchange_rates').upsert(rate, { onConflict: 'rate_date' }).throwOnError();
  }

  /** Todos los productos, también los inactivos. */
  async products(): Promise<AdminProduct[]> {
    const { data } = await this.db
      .from('products')
      .select(PRODUCT_COLUMNS)
      .order('created_at', { ascending: false })
      .throwOnError();
    return data;
  }

  async product(id: string): Promise<AdminProduct | null> {
    const { data } = await this.db.from('products').select('*').eq('id', id).maybeSingle().throwOnError();
    return data;
  }

  async saveProduct(id: string | null, product: ProductInput): Promise<void> {
    const query = id ? this.db.from('products').update(product).eq('id', id) : this.db.from('products').insert(product);
    await query.throwOnError();
  }

  async birds(): Promise<AdminBird[]> {
    const { data } = await this.db
      .from('birds_for_sale')
      .select(BIRD_COLUMNS)
      .order('created_at', { ascending: false })
      .throwOnError();
    return data;
  }

  async bird(id: string): Promise<AdminBird | null> {
    const { data } = await this.db
      .from('birds_for_sale')
      .select(BIRD_COLUMNS)
      .eq('id', id)
      .maybeSingle()
      .throwOnError();
    return data;
  }

  async saveBird(id: string | null, input: BirdInput, previousStock: number): Promise<void> {
    const birds = this.db.from('birds_for_sale');
    if (!id) {
      await birds.insert(input).throwOnError();
      return;
    }

    const { stock, ...details } = input;
    if (stock === previousStock) {
      await birds.update(details).eq('id', id).throwOnError();
      return;
    }

    const { data } = await birds
      .update(input)
      .eq('id', id)
      .eq('stock', previousStock)
      .select('id')
      .maybeSingle()
      .throwOnError();
    if (!data) throw new Error('La existencia cambió. Vuelve a abrir el formulario e intenta de nuevo.');
  }

  async banners(): Promise<AdminBanner[]> {
    const { data } = await this.db.from('banners').select('*').order('sort_order').order('id').throwOnError();
    return data;
  }

  async createBanner(input: BannerInput): Promise<AdminBanner> {
    const { data } = await this.db.from('banners').insert(input).select('*').single().throwOnError();
    return data;
  }

  async updateBanner(id: string, patch: Partial<BannerInput>): Promise<void> {
    await this.db.from('banners').update(patch).eq('id', id).throwOnError();
  }

  async deleteBanner(id: string): Promise<void> {
    await this.db.from('banners').delete().eq('id', id).throwOnError();
  }

  async articles(sectionId: string): Promise<Pick<AdminArticle, 'id' | 'title' | 'published'>[]> {
    const { data } = await this.db
      .from('library_articles')
      .select('id, title, published')
      .eq('section_id', sectionId)
      .order('sort_order')
      .order('title')
      .throwOnError();
    return data;
  }

  async article(id: string): Promise<AdminArticle | null> {
    const { data } = await this.db
      .from('library_articles')
      .select(ARTICLE_COLUMNS)
      .eq('id', id)
      .maybeSingle()
      .throwOnError();
    return data;
  }

  async saveArticle(id: string | null, input: ArticleInput): Promise<void> {
    const articles = this.db.from('library_articles');
    await (id ? articles.update(input).eq('id', id) : articles.insert(input)).throwOnError();
  }

  /** Sube una imagen al bucket público y devuelve su URL. */
  async uploadImage(folder: string, file: File): Promise<string> {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${folder}/${crypto.randomUUID()}.${ext}`;
    const bucket = this.db.storage.from('public-images');
    const { error } = await bucket.upload(path, file, { contentType: file.type });
    if (error) throw error;
    return bucket.getPublicUrl(path).data.publicUrl;
  }
}
