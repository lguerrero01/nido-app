import { inject, Injectable, signal } from '@angular/core';

import { SupabaseService } from './supabase.service';

export interface AnnouncementInput {
  title: string;
  body: string;
  image_url: string | null;
  published: boolean;
  pinned: boolean;
}

export interface Announcement extends AnnouncementInput {
  id: string;
  created_at: string;
}

const VISIT_KEY = 'nido.novedades.visita';
const DISMISS_PREFIX = 'nido.novedades.cerrado.';

@Injectable({ providedIn: 'root' })
export class AnnouncementsService {
  private readonly db = inject(SupabaseService).client;
  private lastVisit = this.read(VISIT_KEY);
  private readonly unreadState = signal(false);
  readonly unread = this.unreadState.asReadonly();

  async list(onlyPublished = true, offset = 0): Promise<Announcement[]> {
    let query = this.db.from('announcements').select('*');
    if (onlyPublished) query = query.eq('published', true);
    const { data } = await query
      .order('pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + 20)
      .throwOnError();
    return data as Announcement[];
  }

  async featured(): Promise<Announcement | null> {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data } = await this.db
      .from('announcements')
      .select('*')
      .eq('published', true)
      .or(`pinned.eq.true,created_at.gte.${since}`)
      .order('pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle()
      .throwOnError();
    const article = data as Announcement | null;
    return article && !this.read(DISMISS_PREFIX + article.id) ? article : null;
  }

  dismiss(id: string): void {
    this.write(DISMISS_PREFIX + id, '1');
  }

  async refreshUnread(): Promise<void> {
    const { data, error } = await this.db
      .from('announcements')
      .select('created_at')
      .eq('published', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!error) this.unreadState.set(!!data && Date.parse(data.created_at) > (Date.parse(this.lastVisit ?? '') || 0));
  }

  visit(): void {
    this.lastVisit = new Date().toISOString();
    this.write(VISIT_KEY, this.lastVisit);
    this.unreadState.set(false);
  }

  async save(input: AnnouncementInput, id?: string): Promise<void> {
    if (id) {
      await this.db.from('announcements').update(input).eq('id', id).select('id').single().throwOnError();
    } else {
      await this.db.from('announcements').insert(input).throwOnError();
    }
  }

  async remove(id: string): Promise<void> {
    await this.db.from('announcements').delete().eq('id', id).select('id').single().throwOnError();
  }

  private read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // El navegador puede deshabilitar el almacenamiento local.
    }
  }
}
