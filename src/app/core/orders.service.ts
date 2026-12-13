import { inject, Injectable } from '@angular/core';

import type { CartItem } from './cart.service';
import type { Customer } from './models';
import { CUSTOMER_COLUMNS, customerName } from './models';
import type { PaymentKind } from './payment-methods.service';
import { SupabaseService } from './supabase.service';

export const ORDER_STATUS = {
  pendiente: 'Pendiente',
  pagado: 'Pagado',
  enviado: 'Enviado',
  entregado: 'Entregado',
  recibido: 'Recibido',
  cancelado: 'Cancelado',
} as const;

export type OrderStatus = keyof typeof ORDER_STATUS;

export const orderNumber = (id: string): string => '#' + id.slice(0, 8).toUpperCase();

export interface DeliveryCoordinates {
  latitude: number;
  longitude: number;
}

export interface Order {
  id: string;
  status: OrderStatus;
  created_at: string;
  received_at: string | null;
  buyer_paid_at: string | null;
  payment_received_at: string | null;
  shipping_address: string | null;
  shipping_lat: number | null;
  shipping_lng: number | null;
  total_usd: number;
  total_bs: number | null;
  payment_method: string | null;
  items: {
    id: string;
    name: string;
    qty: number;
    subtotal_usd: number;
    product_id: string | null;
    bird_id: string | null;
  }[];
}

export interface AdminOrder extends Order {
  user: Customer;
  payment_reference: string | null;
  notes: string | null;
  payment_received_by: string | null;
  received_by_name?: string | null;
}

const COLUMNS =
  'id, status, created_at, received_at, buyer_paid_at, payment_received_at, shipping_address, shipping_lat, shipping_lng, total_usd, total_bs, payment_method, items:order_items(id, name, qty, subtotal_usd, product_id, bird_id)';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly db = inject(SupabaseService).client;

  async create(
    items: CartItem[],
    reference: string,
    method: PaymentKind,
    notes: string,
    address: string,
    coordinates: DeliveryCoordinates | null,
  ): Promise<void> {
    await this.db
      .rpc('create_order', {
        items: items.map(({ id, kind, qty }) => ({ id, kind, qty })),
        payment_reference: method === 'efectivo' ? null : reference.trim(),
        payment_method: method,
        notes: notes.trim(),
        shipping_address: address.trim(),
        shipping_lat: coordinates?.latitude ?? null,
        shipping_lng: coordinates?.longitude ?? null,
      })
      .throwOnError();
  }

  async markPaid(orderId: string): Promise<void> {
    await this.db.rpc('mark_order_paid', { p_order_id: orderId }).throwOnError();
  }

  async confirmCashPayment(orderId: string): Promise<void> {
    await this.db.rpc('confirm_cash_payment', { p_order_id: orderId }).throwOnError();
  }

  async confirmReceived(orderId: string): Promise<void> {
    await this.db.rpc('confirm_order_received', { p_order_id: orderId }).throwOnError();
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
      .select(`${COLUMNS}, payment_reference, notes, payment_received_by, ${CUSTOMER_COLUMNS}`)
      .eq('status', status)
      .order('created_at', { ascending: false })
      .throwOnError();
    const orders = data as unknown as AdminOrder[];
    const adminIds = [...new Set(orders.flatMap((o) => o.payment_received_by ?? []))];
    if (!adminIds.length) return orders;
    const { data: admins } = await this.db
      .from('profiles')
      .select('id, full_name, username, company_name, phone')
      .in('id', adminIds)
      .throwOnError();
    const names = new Map(admins.map((a) => [a.id, customerName(a)]));
    return orders.map((o) => ({ ...o, received_by_name: o.payment_received_by && names.get(o.payment_received_by) }));
  }

  async changeStatus(order: Order, status: Exclude<OrderStatus, 'recibido'>): Promise<void> {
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
