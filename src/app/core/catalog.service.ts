import { inject, Injectable } from '@angular/core';

import type {
  Banner,
  BirdForSale,
  ExchangeRate,
  LibraryArticle,
  LibraryArticlePreview,
  LibrarySection,
  MembershipPlan,
  MembershipPeriod,
  Product,
  ServiceType,
} from './models';
import { SupabaseService } from './supabase.service';

/** Pide una vez y reusa el resultado; si falla, se vuelve a intentar en la próxima llamada. */
function once<T>(load: () => PromiseLike<T>): () => Promise<T> {
  let cache: Promise<T> | undefined;
  return () =>
    (cache ??= Promise.resolve(load()).catch((e) => {
      cache = undefined;
      throw e;
    }));
}

/** Lecturas y escrituras de datos de la app contra Supabase. */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly db = inject(SupabaseService).client;

  async products(): Promise<Product[]> {
    const { data } = await this.db
      .from('products')
      .select('*')
      .eq('active', true)
      .order('created_at', { ascending: false })
      .throwOnError();
    return data;
  }

  async birds(): Promise<BirdForSale[]> {
    const { data } = await this.db
      .from('birds_for_sale')
      .select('*')
      .eq('active', true)
      .order('created_at', { ascending: false })
      .throwOnError();
    return data;
  }

  async birdStocks(ids: string[]): Promise<Map<string, number>> {
    const { data } = await this.db
      .from('birds_for_sale')
      .select('id, stock')
      .eq('active', true)
      .in('id', ids)
      .throwOnError();
    return new Map(data.map(({ id, stock }) => [id, stock]));
  }

  async product(id: string): Promise<Product | null> {
    const { data } = await this.db
      .from('products')
      .select('*')
      .eq('active', true)
      .eq('id', id)
      .maybeSingle()
      .throwOnError();
    return data;
  }

  async bird(id: string): Promise<BirdForSale | null> {
    const { data } = await this.db
      .from('birds_for_sale')
      .select('*')
      .eq('active', true)
      .eq('id', id)
      .maybeSingle()
      .throwOnError();
    return data;
  }

  async banners(): Promise<Banner[]> {
    const { data } = await this.db.from('banners').select('*').eq('active', true).order('sort_order').throwOnError();
    return data;
  }

  async todayRate(): Promise<Pick<ExchangeRate, 'usd_to_ves' | 'usdt_rate'> | null> {
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Caracas', dateStyle: 'short' }).format(
      new Date(),
    );
    const { data } = await this.db
      .from('exchange_rates')
      .select('usd_to_ves, usdt_rate')
      .eq('active', true)
      .lte('rate_date', today)
      .order('rate_date', { ascending: false })
      .limit(1)
      .maybeSingle()
      .throwOnError();
    return data;
  }

  // Datos casi estáticos: se piden una vez por sesión de la app.
  readonly plans = once<MembershipPlan[]>(() =>
    this.db
      .from('membership_plans')
      .select('*')
      .order('price_usd')
      .throwOnError()
      .then((r) => r.data),
  );

  async membership(
    userId: string,
    signal: AbortSignal,
  ): Promise<{
    current: MembershipPeriod | null;
    paid: MembershipPeriod | null;
    payment: MembershipPeriod | null;
  }> {
    const now = new Date().toISOString();
    const periods = () =>
      this.db
        .from('subscriptions')
        .select('id, status, starts_at, ends_at, cancel_at_period_end, plan:membership_plans(name)')
        .eq('user_id', userId)
        .abortSignal(signal);
    const [current, paid, payment] = await Promise.all([
      periods()
        .eq('status', 'active')
        .lte('starts_at', now)
        .gt('ends_at', now)
        .order('ends_at', { ascending: false })
        .limit(1)
        .maybeSingle()
        .throwOnError(),
      periods()
        .in('status', ['active', 'expired'])
        .not('ends_at', 'is', null)
        .order('ends_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle()
        .throwOnError(),
      periods()
        .in('status', ['pending', 'cancelled'])
        .order('status')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
        .throwOnError(),
    ]);
    return {
      current: current.data as unknown as MembershipPeriod | null,
      paid: paid.data as unknown as MembershipPeriod | null,
      payment: payment.data as unknown as MembershipPeriod | null,
    };
  }

  async setSubscriptionCancellation(cancel: boolean): Promise<void> {
    await this.db.rpc('set_subscription_cancellation', { cancel_at_end: cancel }).throwOnError();
  }

  async requestSubscription(planId: string, paymentReference: string, paymentMethod: string): Promise<void> {
    await this.db
      .from('subscriptions')
      .insert({ plan_id: planId, payment_reference: paymentReference.trim(), payment_method: paymentMethod })
      .throwOnError();
  }

  readonly sections = once<LibrarySection[]>(() =>
    this.db
      .from('library_sections')
      .select('*')
      .order('sort_order')
      .throwOnError()
      .then((r) => r.data),
  );

  async articlePreviews(sectionId: string): Promise<LibraryArticlePreview[]> {
    const { data } = await this.db
      .from('library_article_previews')
      .select('*')
      .eq('section_id', sectionId)
      .order('sort_order')
      .order('title')
      .order('id')
      .throwOnError();
    return data;
  }

  async searchableArticlePreviews(signal: AbortSignal): Promise<LibraryArticlePreview[]> {
    const articles: LibraryArticlePreview[] = [];
    const pageSize = 500;
    while (true) {
      const { data } = await this.db
        .from('library_article_previews')
        .select('*')
        .order('sort_order')
        .order('title')
        .order('id')
        .range(articles.length, articles.length + pageSize - 1)
        .abortSignal(signal)
        .throwOnError();
      articles.push(...data);
      if (data.length < pageSize) break;
    }
    // Orden del árbol: cada sección principal seguida de sus subsecciones.
    const sections = await this.sections();
    const tree = sections
      .filter((s) => !s.parent_id)
      .flatMap((root) => [root, ...sections.filter((s) => s.parent_id === root.id)]);
    const sectionOrder = new Map(tree.map(({ id }, index) => [id, index]));
    return articles.sort(
      (a, b) =>
        (sectionOrder.get(a.section_id) ?? Number.MAX_SAFE_INTEGER) -
        (sectionOrder.get(b.section_id) ?? Number.MAX_SAFE_INTEGER),
    );
  }

  async article(slug: string): Promise<LibraryArticle | null> {
    const { data } = await this.db.from('library_articles').select('*').eq('slug', slug).maybeSingle().throwOnError();
    return data;
  }

  async requestService(type: ServiceType, message: string): Promise<void> {
    await this.db.from('service_requests').insert({ type, message }).throwOnError();
  }
}
