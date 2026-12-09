import { inject, Injectable } from '@angular/core';

import { SupabaseService } from './supabase.service';

export const BUYBACK_PRODUCTS = { huevos: 'Huevos', aves: 'Aves' } as const;
export const BUYBACK_STATUS = {
  nuevo: 'Nuevo',
  contactado: 'Contactado',
  comprado: 'Comprado',
  descartado: 'Descartado',
} as const;

export type BuybackProduct = keyof typeof BUYBACK_PRODUCTS;
export type BuybackStatus = keyof typeof BUYBACK_STATUS;

export interface BuybackSubmission {
  product: BuybackProduct;
  quantity: number;
  unit: string;
  expected_price_usd: number | null;
  location: string;
  phone: string;
  notes: string | null;
}

export interface BuybackOffer extends BuybackSubmission {
  id: string;
  status: BuybackStatus;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class BuybackService {
  private readonly db = inject(SupabaseService).client;

  async myOffers(userId: string): Promise<BuybackOffer[]> {
    const { data, error } = await this.db
      .from('buyback_offers')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false });
    if (error) throw error;
    return data;
  }

  async adminOffers(status: BuybackStatus | 'todas'): Promise<BuybackOffer[]> {
    const query = this.db.from('buyback_offers').select('*');
    if (status !== 'todas') query.eq('status', status);
    const { data, error } = await query.order('created_at', { ascending: false }).order('id', { ascending: false });
    if (error) throw error;
    return data;
  }

  async submit(offer: BuybackSubmission): Promise<void> {
    const { error } = await this.db.from('buyback_offers').insert(offer);
    if (error) throw error;
  }

  async changeStatus(offer: BuybackOffer, status: BuybackStatus): Promise<void> {
    const { error } = await this.db
      .from('buyback_offers')
      .update({ status })
      .eq('id', offer.id)
      .eq('status', offer.status)
      .select('id')
      .single();
    if (error) throw error;
  }
}
