import { inject, Injectable } from '@angular/core';
import { AlertController } from '@ionic/angular';

import { SupabaseService } from './supabase.service';
import { ToastService } from './toast.service';
import { textError } from './validation';

export const CONTENT_LABELS = { review: 'Reseña', post: 'Publicación', comment: 'Comentario' } as const;
export type ContentType = keyof typeof CONTENT_LABELS;
export type ModerationAction = 'hide' | 'show' | 'delete';

export interface FeedEntry {
  id: string;
  created_at: string;
}

export function feedPage<T extends FeedEntry>(
  rows: T[],
): {
  rows: T[];
  hasMore: boolean;
  cursor?: FeedEntry;
} {
  return { rows: rows.slice(0, 20), hasMore: rows.length > 20, cursor: rows[19] };
}

interface Authored extends FeedEntry {
  user_id: string;
  author_name: string;
  author_is_admin: boolean;
}

export interface Message extends Authored {
  body: string;
}

interface ReviewDraft extends FeedEntry {
  rating: number;
  comment: string | null;
  hidden: boolean;
}

type Review = ReviewDraft & Authored;

export interface ReviewStats {
  product_id: string | null;
  bird_id: string | null;
  average: number;
  count: number;
}

export interface CatalogTarget {
  id: string;
  kind: 'product' | 'bird';
}

export interface ModerationEntry extends Authored {
  target_type: ContentType;
  body: string | null;
  rating: number | null;
  hidden: boolean;
}

export interface ContentReport extends FeedEntry {
  target_type: ContentType;
  reason: string | null;
  reporter_name: string;
  body: string | null;
  rating: number | null;
  target_exists: boolean;
}

const reviewTarget = ({ kind, id }: CatalogTarget) => ({
  p_product_id: kind === 'product' ? id : null,
  p_bird_id: kind === 'bird' ? id : null,
});

export function communityError(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === 'object' &&
    'code' in error &&
    'message' in error &&
    ['P0001', 'P0002', '22023'].includes(String(error.code))
  ) {
    return String(error.message);
  }
  return fallback;
}

@Injectable({ providedIn: 'root' })
export class CommunityService {
  private readonly db = inject(SupabaseService).client;
  private readonly alert = inject(AlertController);
  private readonly toast = inject(ToastService);

  async reviews(target: CatalogTarget, cursor?: FeedEntry): Promise<Review[]> {
    const column = target.kind === 'bird' ? 'bird_id' : 'product_id';
    let query = this.db.from('public_reviews').select('*').eq(column, target.id);
    if (cursor) query = query.or(this.before(cursor));
    const { data } = await query
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(21)
      .throwOnError();
    return data as Review[];
  }

  async stats(target: CatalogTarget): Promise<ReviewStats | null> {
    const { data } = await this.db
      .from('review_stats')
      .select('*')
      .eq(target.kind === 'bird' ? 'bird_id' : 'product_id', target.id)
      .maybeSingle()
      .throwOnError();
    return data as ReviewStats | null;
  }

  async reviewStats(ids: string[], kind: CatalogTarget['kind']): Promise<ReviewStats[]> {
    const batches = [];
    for (let start = 0; start < ids.length; start += 100) {
      batches.push(
        this.db
          .from('review_stats')
          .select('*')
          .in(kind === 'bird' ? 'bird_id' : 'product_id', ids.slice(start, start + 100))
          .throwOnError(),
      );
    }
    return (await Promise.all(batches)).flatMap(({ data }) => data as ReviewStats[]);
  }

  async reviewAccess(target: CatalogTarget): Promise<{ eligible: boolean; own: ReviewDraft | null }> {
    const params = reviewTarget(target);
    const [eligibility, own] = await Promise.all([
      this.db.rpc('can_review', params).throwOnError(),
      this.db.rpc('my_review', params).maybeSingle().throwOnError(),
    ]);
    return { eligible: eligibility.data === true, own: own.data as ReviewDraft | null };
  }

  async saveReview(target: CatalogTarget, rating: number, comment: string): Promise<void> {
    await this.db
      .rpc('upsert_review', {
        ...reviewTarget(target),
        p_rating: rating,
        p_comment: comment.trim() || null,
      })
      .throwOnError();
  }

  async messages(postId?: string, cursor?: FeedEntry, focusPost?: string): Promise<Message[]> {
    let query = postId
      ? this.db.from('public_community_comments').select('*').eq('post_id', postId)
      : this.db.from('public_community_posts').select('*');
    if (focusPost && !postId) query = query.eq('id', focusPost);
    if (cursor) query = query.or(this.before(cursor));
    const { data } = await query
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(21)
      .throwOnError();
    return data as Message[];
  }

  private before({ created_at, id }: FeedEntry): string {
    return `created_at.lt.${created_at},and(created_at.eq.${created_at},id.lt.${id})`;
  }

  async publish(body: string, postId?: string): Promise<void> {
    if (postId) {
      await this.db.from('community_comments').insert({ post_id: postId, body: body.trim() }).throwOnError();
    } else {
      await this.db.from('community_posts').insert({ body: body.trim() }).throwOnError();
    }
  }

  async manage(type: ContentType, id: string, action: ModerationAction): Promise<void> {
    await this.db.rpc('manage_community_content', { p_type: type, p_id: id, p_action: action }).throwOnError();
  }

  async confirmDelete(message: string): Promise<boolean> {
    const dialog = await this.alert.create({
      header: 'Confirmar eliminación',
      message,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Borrar', role: 'confirm' },
      ],
    });
    await dialog.present();
    return (await dialog.onDidDismiss()).role === 'confirm';
  }

  async report(type: ContentType, id: string): Promise<void> {
    const dialog = await this.alert.create({
      header: 'Reportar contenido',
      inputs: [
        {
          name: 'reason',
          type: 'textarea',
          placeholder: 'Motivo (opcional)',
          attributes: { maxlength: 300, 'aria-label': 'Motivo (opcional)' },
        },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Enviar reporte',
          role: 'confirm',
          handler: (values: { reason?: string }) => {
            const error = textError(values.reason, 300);
            if (!error) return true;
            dialog.message = error;
            return false;
          },
        },
      ],
    });
    await dialog.present();
    const { role, data } = await dialog.onDidDismiss<{ values?: { reason?: string } }>();
    if (role !== 'confirm' || textError(data?.values?.reason, 300)) return;
    const { error } = await this.db.from('content_reports').insert({
      target_type: type,
      target_id: id,
      reason: data?.values?.reason?.trim() || null,
    });
    await this.toast.show(
      error?.code === '23505'
        ? 'Ya reportaste este contenido.'
        : error
          ? 'No se pudo enviar el reporte. Intenta de nuevo.'
          : 'Reporte enviado.',
    );
  }

  async moderation(type: ContentType, offset: number): Promise<ModerationEntry[]> {
    const { data } = await this.db
      .from('community_moderation')
      .select('*')
      .eq('target_type', type)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + 20)
      .throwOnError();
    return data as ModerationEntry[];
  }

  async reports(offset: number): Promise<ContentReport[]> {
    const { data } = await this.db
      .from('pending_content_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + 20)
      .throwOnError();
    return data as ContentReport[];
  }

  async resolve(id: string, action: 'hide' | 'delete' | 'dismiss'): Promise<void> {
    await this.db.rpc('resolve_content_report', { p_report_id: id, p_action: action }).throwOnError();
  }
}
