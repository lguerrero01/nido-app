import { inject, Injectable } from '@angular/core';

import type {
  AdminServiceRequest,
  AdminSubscription,
  ExchangeRate,
  Product,
  RequestStatus,
  SubscriptionStatus,
} from './models';
import { SupabaseService } from './supabase.service';

export type AdminProduct = Product & { active: boolean };
export type ProductInput = Omit<AdminProduct, 'id'>;

const PRODUCT_COLUMNS = 'id, category, name, brand, price_usd, description, images, is_offer, is_recommended, active';
const CUSTOMER = 'user:profiles(full_name, username, company_name, phone)';

/** Lecturas y escrituras del panel de administración. RLS (admin_all) da el acceso. */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly db = inject(SupabaseService).client;

  async subscriptions(status: SubscriptionStatus): Promise<AdminSubscription[]> {
    const { data } = await this.db
      .from('subscriptions')
      .select(
        `id, status, payment_reference, amount_usd, created_at, ends_at, plan:membership_plans(name), ${CUSTOMER}`,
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
      .select(`id, type, message, status, created_at, ${CUSTOMER}`)
      .eq('status', status)
      .order('created_at', { ascending: false })
      .limit(100)
      .throwOnError();
    return data as unknown as AdminServiceRequest[];
  }

  async setRequestStatus(id: string, status: RequestStatus): Promise<void> {
    await this.db.from('service_requests').update({ status }).eq('id', id).throwOnError();
  }

  async rates(): Promise<ExchangeRate[]> {
    const { data } = await this.db
      .from('exchange_rates')
      .select('id, rate_date, usd_to_ves, source')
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
    const { data } = await this.db.from('products').select(PRODUCT_COLUMNS).eq('id', id).maybeSingle().throwOnError();
    return data;
  }

  async saveProduct(id: string | null, product: ProductInput): Promise<void> {
    const query = id ? this.db.from('products').update(product).eq('id', id) : this.db.from('products').insert(product);
    await query.throwOnError();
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
