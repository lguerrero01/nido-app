import { inject, Injectable } from '@angular/core';

import { SupabaseService } from './supabase.service';

export const PAYMENT_LABELS = {
  pago_movil: 'Pago móvil',
  transferencia: 'Transferencia bancaria',
  binance: 'Binance',
  efectivo: 'Efectivo',
} as const;

export type PaymentKind = keyof typeof PAYMENT_LABELS;

export const PAYMENT_FIELDS = {
  bank: 'Banco',
  phone: 'Teléfono',
  document: 'Cédula / RIF',
  holder: 'Titular',
  account: 'Número de cuenta',
  pay_id: 'Binance Pay ID',
  email: 'Correo',
  network: 'Red',
  address: 'Dirección de billetera',
} as const;

type PaymentField = keyof typeof PAYMENT_FIELDS;

export const PAYMENT_FIELDS_BY_KIND: Record<PaymentKind, readonly PaymentField[]> = {
  pago_movil: ['bank', 'phone', 'document', 'holder'],
  transferencia: ['bank', 'account', 'document', 'holder'],
  binance: ['pay_id', 'email', 'network', 'address'],
  efectivo: [],
};

export interface PaymentMethodInput {
  kind: PaymentKind;
  label: string;
  details: Partial<Record<PaymentField, string>>;
  instructions: string | null;
  active: boolean;
  sort: number;
}

export interface PaymentMethod extends PaymentMethodInput {
  id: string;
}

export function paymentLabel(value: string | null): string {
  if (value && Object.hasOwn(PAYMENT_LABELS, value)) return PAYMENT_LABELS[value as PaymentKind];
  return value || '—';
}

@Injectable({ providedIn: 'root' })
export class PaymentMethodsService {
  private readonly db = inject(SupabaseService).client;

  async list(activeOnly = true): Promise<PaymentMethod[]> {
    const query = this.db.from('payment_methods').select('id, kind, label, details, instructions, active, sort');
    if (activeOnly) query.eq('active', true);
    const { data } = await query.order('sort').order('label').order('id').throwOnError();
    return data;
  }

  async save(method: PaymentMethodInput, id?: string): Promise<void> {
    const table = this.db.from('payment_methods');
    if (id) {
      await table.update(method).eq('id', id).select('id').single().throwOnError();
    } else {
      await table.insert(method).throwOnError();
    }
  }
}
