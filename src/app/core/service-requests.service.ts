import { inject, Injectable } from '@angular/core';

import type { Customer, ServiceRequest, ServiceRequestReply } from './models';
import { CUSTOMER_COLUMNS } from './models';
import { SupabaseService } from './supabase.service';

const COLUMNS = 'id, type, message, status, created_at';
const PAGE_SIZE = 100;

interface RequestThread {
  request: ServiceRequest & { user?: Customer };
  replies: ServiceRequestReply[];
}

@Injectable({ providedIn: 'root' })
export class ServiceRequestsService {
  private readonly db = inject(SupabaseService).client;

  async list(userId: string, page: number, signal: AbortSignal): Promise<{ rows: ServiceRequest[]; hasMore: boolean }> {
    const start = page * PAGE_SIZE;
    const { data } = await this.db
      .from('service_requests')
      .select(COLUMNS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(start, start + PAGE_SIZE)
      .abortSignal(signal)
      .throwOnError();
    return { rows: data.slice(0, PAGE_SIZE), hasMore: data.length > PAGE_SIZE };
  }

  async detail(id: string, userId: string, admin: boolean, signal: AbortSignal): Promise<RequestThread | null> {
    const query = this.db
      .from('service_requests')
      .select(admin ? `${COLUMNS}, ${CUSTOMER_COLUMNS}` : COLUMNS)
      .eq('id', id);
    if (!admin) query.eq('user_id', userId);
    const { data } = await query.abortSignal(signal).maybeSingle().throwOnError();
    if (!data) return null;

    const request = data as unknown as RequestThread['request'];
    const replies: ServiceRequestReply[] = [];
    while (true) {
      const { data: batch } = await this.db
        .from('service_request_replies')
        .select('id, author_is_admin, body, created_at')
        .eq('request_id', id)
        .order('created_at')
        .order('id')
        .range(replies.length, replies.length + PAGE_SIZE - 1)
        .abortSignal(signal)
        .throwOnError();
      replies.push(...batch);
      if (batch.length < PAGE_SIZE) return { request, replies };
    }
  }

  async reply(id: string, body: string): Promise<void> {
    await this.db.rpc('reply_service_request', { p_request_id: id, p_body: body }).throwOnError();
  }
}
