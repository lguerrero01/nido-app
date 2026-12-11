import { inject, Injectable } from '@angular/core';

import { AuthService } from '../../core/auth.service';
import { SupabaseService } from '../../core/supabase.service';

import type { AdminFlock, Flock, FlockAlert, FlockFields, FlockWeek } from './flock-data';

const PAGE_SIZE = 100;

@Injectable({ providedIn: 'root' })
export class FlocksService {
  private readonly db = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  private async allRows<T>(page: (start: number, end: number) => PromiseLike<{ data: T[] }>): Promise<T[]> {
    const rows: T[] = [];
    for (let start = 0; ; start += PAGE_SIZE) {
      const { data } = await page(start, start + PAGE_SIZE - 1);
      rows.push(...data);
      if (data.length < PAGE_SIZE) return rows;
    }
  }

  list(userId: string, signal: AbortSignal): Promise<Flock[]> {
    return this.allRows<Flock>((start, end) =>
      this.db
        .from('flocks')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .order('id')
        .range(start, end)
        .abortSignal(signal)
        .throwOnError(),
    );
  }

  async detail(id: string, admin: boolean, signal: AbortSignal): Promise<{ flock: Flock; weeks: FlockWeek[] }> {
    const query = this.db.from('flocks').select('*').eq('id', id);
    if (!admin) query.eq('user_id', this.auth.session()?.user.id ?? '');
    const [{ data: flock }, { data: weeks }] = await Promise.all([
      query.abortSignal(signal).single().throwOnError(),
      this.db.from('flock_weeks').select('*').eq('flock_id', id).order('week').abortSignal(signal).throwOnError(),
    ]);
    return { flock, weeks };
  }

  alerts(id: string, signal: AbortSignal): Promise<FlockAlert[]> {
    return this.allRows<FlockAlert>((start, end) =>
      this.db
        .from('flock_alerts')
        .select('id, week, message, created_at')
        .eq('flock_id', id)
        .order('created_at', { ascending: false })
        .order('id')
        .range(start, end)
        .abortSignal(signal)
        .throwOnError(),
    );
  }

  async create(fields: FlockFields): Promise<string> {
    const { data } = await this.db.from('flocks').insert(fields).select('id').single().throwOnError();
    return data.id;
  }

  async update(id: string, fields: Partial<FlockFields> | { closed_at: string }): Promise<Flock> {
    const { data } = await this.db
      .from('flocks')
      .update(fields)
      .eq('id', id)
      .eq('user_id', this.auth.session()?.user.id ?? '')
      .select()
      .single()
      .throwOnError();
    return data;
  }

  async remove(id: string): Promise<void> {
    await this.db
      .from('flocks')
      .delete()
      .eq('id', id)
      .eq('user_id', this.auth.session()?.user.id ?? '')
      .select('id')
      .single()
      .throwOnError();
  }

  async saveWeek(id: string, week: FlockWeek): Promise<FlockWeek> {
    const { data } = await this.db
      .from('flock_weeks')
      .upsert({ ...week, flock_id: id }, { onConflict: 'flock_id,week' })
      .select()
      .single()
      .throwOnError();
    return data;
  }

  listAdmin(signal: AbortSignal): Promise<AdminFlock[]> {
    return this.allRows<AdminFlock>((start, end) =>
      this.db
        .rpc('admin_list_flocks')
        .order('last_loaded_at', { ascending: false, nullsFirst: false })
        .order('id')
        .range(start, end)
        .abortSignal(signal)
        .throwOnError(),
    );
  }

  async sendAlert(id: string, week: number | null, message: string): Promise<void> {
    await this.db.rpc('admin_send_flock_alert', { p_flock_id: id, p_week: week, p_message: message }).throwOnError();
  }
}
