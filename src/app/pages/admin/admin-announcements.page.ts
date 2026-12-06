import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonContent, IonHeader } from '@ionic/angular';
import type { ViewWillEnter } from '@ionic/angular';

import { AnnouncementsService, type Announcement } from '../../core/announcements.service';
import { CommunityService, feedPage } from '../../core/community.service';
import { ToastService } from '../../core/toast.service';
import { textError } from '../../core/validation';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

import { ImageListComponent } from './image-list.component';

@Component({
  selector: 'app-admin-announcements',
  imports: [FormsModule, ImageListComponent, IonButton, IonContent, IonHeader, SkeletonComponent, ToolbarComponent],
  templateUrl: './admin-announcements.page.html',
  styleUrl: '../../shared/community.scss',
})
export class AdminAnnouncementsPage implements ViewWillEnter {
  protected titleError(): string | null {
    return textError(this.title(), 120, 3);
  }

  protected bodyError(): string | null {
    return textError(this.body(), 4000);
  }

  private readonly announcements = inject(AnnouncementsService);
  private readonly community = inject(CommunityService);
  private readonly toast = inject(ToastService);
  protected readonly initial = resource({ loader: async () => feedPage(await this.announcements.list(false)) });
  protected readonly page = linkedSignal(() => (this.initial.hasValue() ? this.initial.value() : feedPage([])));
  protected readonly draft = signal<Announcement | null>(null);
  protected readonly title = linkedSignal(() => this.draft()?.title ?? '');
  protected readonly body = linkedSignal(() => this.draft()?.body ?? '');
  protected readonly published = linkedSignal(() => this.draft()?.published ?? true);
  protected readonly pinned = linkedSignal(() => this.draft()?.pinned ?? false);
  protected readonly images = linkedSignal(() => {
    const image = this.draft()?.image_url;
    return image ? [image] : [];
  });
  protected readonly busy = signal(false);
  protected readonly uploading = signal(false);
  protected readonly disabled = computed(() => this.busy() || this.uploading());

  ionViewWillEnter(): void {
    this.initial.reload();
  }

  protected async more(): Promise<void> {
    const { rows } = this.page();
    await this.run('No se pudieron cargar más comunicados.', async () => {
      const next = feedPage(await this.announcements.list(false, rows.length));
      this.page.set({ ...next, rows: [...rows, ...next.rows] });
    });
  }

  protected reset(): void {
    this.draft.set(null);
    this.title.set('');
    this.body.set('');
    this.published.set(true);
    this.pinned.set(false);
    this.images.set([]);
  }

  protected async save(): Promise<void> {
    const title = this.title().trim();
    if (this.initial.isLoading() || this.titleError() || this.bodyError()) return;
    await this.run('No se pudo guardar el comunicado.', async () => {
      await this.announcements.save(
        {
          title,
          body: this.body().trim(),
          image_url: this.images()[0] ?? null,
          published: this.published(),
          pinned: this.pinned(),
        },
        this.draft()?.id,
      );
      this.reset();
      this.initial.reload();
      await this.toast.show('Comunicado guardado.');
    });
  }

  protected async remove(article: Announcement): Promise<void> {
    await this.run('No se pudo borrar el comunicado.', async () => {
      if (!(await this.community.confirmDelete('¿Quieres borrar este comunicado?'))) return;
      await this.announcements.remove(article.id);
      if (this.draft()?.id === article.id) this.reset();
      this.initial.reload();
      await this.toast.show('Comunicado borrado.');
    });
  }

  private async run(fallback: string, action: () => Promise<void>): Promise<void> {
    if (this.disabled()) return;
    this.busy.set(true);
    try {
      await action();
    } catch {
      await this.toast.show(fallback);
    } finally {
      this.busy.set(false);
    }
  }
}
