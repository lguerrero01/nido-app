import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';

import { AuthService } from './auth.service';
import type { OrderStatus } from './orders.service';
import { ORDER_STATUS, orderNumber } from './orders.service';
import { SupabaseService } from './supabase.service';
import { ToastService } from './toast.service';

interface OrderNotification {
  id: string;
  order_id: string;
  status: OrderStatus;
}

interface NotificationConnection {
  userId: string;
  load?: { readIds: Set<string> };
}

const TABLE = 'order_notifications';

@Injectable({ providedIn: 'root' })
export class OrderNotificationsService {
  private readonly db = inject(SupabaseService).client;
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  private readonly userId = computed(() => this.auth.session()?.user.id);
  private readonly unreadState = signal<OrderNotification[]>([]);
  private connection?: NotificationConnection;
  private channelNumber = 0;

  readonly unread = computed(() => {
    const unread = this.unreadState();
    return this.connection?.userId === this.userId() ? unread : [];
  });
  readonly unreadCount = computed(() => this.unread().length);

  constructor() {
    effect((onCleanup) => {
      const userId = this.userId();
      this.unreadState.set([]);
      if (!userId) return;

      const connection: NotificationConnection = { userId };
      this.connection = connection;
      const isCurrent = () => this.connection === connection && this.userId() === userId;
      const load = async () => {
        const request = { readIds: new Set<string>() };
        connection.load = request;
        const previousIds = new Set(untracked(this.unreadState).map(({ id }) => id));
        const { data, error } = await this.db
          .from(TABLE)
          .select('id, order_id, status')
          .eq('user_id', userId)
          .is('read_at', null)
          .order('created_at', { ascending: false });
        if (!isCurrent() || connection.load !== request) return;
        connection.load = undefined;
        if (error) return;
        const loaded = (data as OrderNotification[]).filter(({ id }) => !request.readIds.has(id));
        const ids = new Set(loaded.map(({ id }) => id));
        this.unreadState.update((current) => {
          const inserted = current.filter(({ id }) => !previousIds.has(id) && !ids.has(id));
          const next = [...inserted, ...loaded];
          return next.length === current.length && next.every(({ id }, index) => id === current[index].id)
            ? current
            : next;
        });
      };

      const channel = this.db
        .channel(`order-notifications:${userId}:${++this.channelNumber}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: TABLE, filter: `user_id=eq.${userId}` },
          ({ new: notification }) => {
            if (!isCurrent() || notification['user_id'] !== userId) return;
            const row = notification as OrderNotification;
            this.unreadState.update((current) => (current.some(({ id }) => id === row.id) ? current : [row, ...current]));
            void this.toast.show(`Tu pedido ${orderNumber(row.order_id)} ahora está: ${ORDER_STATUS[row.status]}`);
          },
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED' && isCurrent()) void load();
        });

      void load();
      onCleanup(() => {
        this.connection = undefined;
        void this.db.removeChannel(channel);
      });
    });
  }

  async markAllRead(): Promise<void> {
    const connection = this.connection;
    const ids = new Set(this.unread().map(({ id }) => id));
    if (!connection || !ids.size) return;

    await this.db
      .from(TABLE)
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', connection.userId)
      .is('read_at', null)
      .in('id', [...ids])
      .throwOnError();

    if (this.connection !== connection || this.userId() !== connection.userId) return;
    ids.forEach((id) => connection.load?.readIds.add(id));
    this.unreadState.update((current) => current.filter(({ id }) => !ids.has(id)));
  }
}

export const unreadOrderLabel = (label: string, count: number): string =>
  count ? `${label}, ${count} ${count === 1 ? 'aviso nuevo' : 'avisos nuevos'}` : label;
