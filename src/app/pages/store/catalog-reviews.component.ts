import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { communityError, CommunityService, type CatalogTarget, feedPage } from '../../core/community.service';
import { ToastService } from '../../core/toast.service';
import { textError, numberError } from '../../core/validation';
import { SkeletonComponent } from '../../shared/skeleton.component';

@Component({
  selector: 'app-catalog-reviews',
  imports: [DatePipe, DecimalPipe, FormsModule, IonButton, SkeletonComponent],
  styleUrls: ['../../shared/community.scss', './catalog-reviews.component.scss'],
  templateUrl: './catalog-reviews.component.html',
})
export class CatalogReviewsComponent {
  protected ratingError(): string | null {
    return numberError(this.rating(), 1, 5, 0);
  }

  protected commentError(): string | null {
    return textError(this.comment(), 1000);
  }

  private readonly community = inject(CommunityService);
  private readonly toast = inject(ToastService);
  protected readonly auth = inject(AuthService);
  readonly target = input.required<CatalogTarget>();

  protected readonly reviews = resource({
    params: () => this.target(),
    loader: async ({ params }) => {
      const [rows, stats] = await Promise.all([this.community.reviews(params), this.community.stats(params)]);
      return { page: feedPage(rows), stats };
    },
  });
  protected readonly access = resource({
    params: () => (this.auth.session()?.user.id ? { target: this.target() } : undefined),
    loader: ({ params }) => this.community.reviewAccess(params.target),
  });
  protected readonly page = linkedSignal(() => (this.reviews.hasValue() ? this.reviews.value().page : feedPage([])));
  protected readonly rating = linkedSignal(() => (this.access.hasValue() ? (this.access.value().own?.rating ?? 0) : 0));
  protected readonly comment = linkedSignal(() =>
    this.access.hasValue() ? (this.access.value().own?.comment ?? '') : '',
  );
  protected readonly stars = [1, 2, 3, 4, 5];
  protected readonly busy = signal(false);

  protected report(id: string): void {
    void this.community.report('review', id);
  }

  protected async more(): Promise<void> {
    const { rows, hasMore, cursor } = this.page();
    if (!hasMore) return;
    await this.run('No se pudieron cargar más reseñas.', async () => {
      const target = this.target();
      const next = feedPage(await this.community.reviews(target, cursor));
      if (target === this.target()) this.page.set({ ...next, rows: [...rows, ...next.rows] });
    });
  }

  protected async save(): Promise<void> {
    const rating = this.rating();
    if (this.ratingError() || this.commentError() || !this.access.hasValue() || !this.access.value().eligible) return;
    await this.run('No se pudo guardar la reseña.', async () => {
      await this.community.saveReview(this.target(), rating, this.comment());
      this.reload();
      await this.toast.show('Reseña guardada.');
    });
  }

  protected async remove(id: string): Promise<void> {
    await this.run('No se pudo borrar la reseña.', async () => {
      if (!(await this.community.confirmDelete('¿Quieres borrar tu reseña?'))) return;
      await this.community.manage('review', id, 'delete');
      this.reload();
      await this.toast.show('Reseña borrada.');
    });
  }

  private reload(): void {
    this.reviews.reload();
    this.access.reload();
  }

  private async run(fallback: string, action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await action();
    } catch (error) {
      await this.toast.show(communityError(error, fallback));
    } finally {
      this.busy.set(false);
    }
  }
}
