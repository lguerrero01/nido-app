import { inject, Injectable } from '@angular/core';

import type { CartItem } from './cart.service';
import type { Customer } from './models';
import { CUSTOMER_COLUMNS } from './models';
import { SupabaseService } from './supabase.service';

export const ORDER_STATUS = {
  pendiente: 'Pendiente',
  pagado: 'Pagado',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
} as const;

export type OrderStatus = keyof typeof ORDER_STATUS;

export interface Order {
  id: string;
  status: OrderStatus;
  created_at: string;
  total_usd: number;
  total_bs: number | null;
  payment_method: string | null;
  items: { id: string; name: string; qty: number; subtotal_usd: number }[];
}

export interface AdminOrder extends Order {
  user: Customer;
  payment_reference: string | null;
  notes: string | null;
}

const COLUMNS =
  'id, status, created_at, total_usd, total_bs, payment_method, items:order_items(id, name, qty, subtotal_usd)';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly db = inject(SupabaseService).client;

  async create(items: CartItem[], reference: string, method: string, notes: string): Promise<void> {
    await this.db
      .rpc('create_order', {
        items: items.map(({ id, kind, qty }) => ({ id, kind, qty })),
        payment_reference: reference.trim(),
        payment_method: method,
        notes: notes.trim(),
      })
      .throwOnError();
  }

  async mine(userId: string): Promise<Order[]> {
    const { data } = await this.db
      .from('orders')
      .select(COLUMNS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .throwOnError();
    return data as Order[];
  }

  async adminOrders(status: OrderStatus): Promise<AdminOrder[]> {
    const { data } = await this.db
      .from('orders')
      .select(`${COLUMNS}, payment_reference, notes, ${CUSTOMER_COLUMNS}`)
      .eq('status', status)
      .order('created_at', { ascending: false })
      .throwOnError();
    return data as unknown as AdminOrder[];
  }

  async changeStatus(order: Order, status: OrderStatus): Promise<void> {
    await this.db
      .from('orders')
      .update({ status })
      .eq('id', order.id)
      .eq('status', order.status)
      .select('id')
      .single()
      .throwOnError();
  }
}
