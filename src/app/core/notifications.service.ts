import { computed, effect, inject, Injectable, signal } from '@angular/core';

import { AuthService } from './auth.service';
import { SupabaseService } from './supabase.service';
import { ToastService } from './toast.service';

interface Notification {
  id: string;
  kind: 'product' | 'community' | 'announcement' | 'flock_alert' | 'service_reply';
  title: string;
  body: string;
  url: string;
  read_at: string | null;
  created_at: string;
}

const TABLE = 'notifications';
const PAGE_SIZE = 20;

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly db = inject(SupabaseService).client;
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  readonly userId = computed(() => this.auth.session()?.user.id);
  private readonly unread = signal<{ userId: string; count: number } | undefined>(undefined);
  private readonly version = signal(0);
  private channelNumber = 0;

  readonly revision = this.version.asReadonly();
  readonly unreadCount = computed(() => {
    const unread = this.unread();
    return unread && unread.userId === this.userId() ? unread.count : 0;
  });

  constructor() {
    effect((onCleanup) => {
      const userId = this.userId();
      this.unread.set(undefined);
      if (!userId) return;

      let connected = true;
      const filter = { schema: 'public', table: TABLE, filter: `user_id=eq.${userId}` };
      const channel = this.db
        .channel(`notifications:${userId}:${++this.channelNumber}`)
        .on('postgres_changes', { ...filter, event: 'INSERT' }, ({ new: row }) => {
          if (!connected || this.userId() !== userId) return;
          this.refresh();
          void this.toast.show((row as Notification).title);
        })
        .on('postgres_changes', { ...filter, event: 'UPDATE' }, () => {
          if (connected && this.userId() === userId) this.refresh();
        })
        .subscribe((status) => {
          if (status === 'SUBSCRIBED' && connected && this.userId() === userId) this.refresh();
        });
      onCleanup(() => {
        connected = false;
        void this.db.removeChannel(channel);
      });
    });

    effect((onCleanup) => {
      const userId = this.userId();
      this.revision();
      if (!userId) return;
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      void this.loadCount(userId, controller.signal);
    });
  }

  refresh(): void {
    this.version.update((version) => version + 1);
  }

  private async loadCount(userId: string, signal: AbortSignal): Promise<void> {
    const { count, error } = await this.db
      .from(TABLE)
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('read_at', null)
      .abortSignal(signal);
    if (!error && !signal.aborted && userId === this.userId()) this.unread.set({ userId, count: count ?? 0 });
  }

  async list(userId: string, page: number, signal: AbortSignal): Promise<{ rows: Notification[]; hasMore: boolean }> {
    const start = page * PAGE_SIZE;
    const { data } = await this.db
      .from(TABLE)
      .select('id, kind, title, body, url, read_at, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(start, start + PAGE_SIZE)
      .abortSignal(signal)
      .throwOnError();
    return { rows: data.slice(0, PAGE_SIZE), hasMore: data.length > PAGE_SIZE };
  }

  async markRead(id: string): Promise<void> {
    const userId = this.userId();
    if (!userId) return;
    await this.db
      .from(TABLE)
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('id', id)
      .is('read_at', null)
      .throwOnError();
    if (this.userId() === userId) this.refresh();
  }
}
