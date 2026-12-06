import { DatePipe } from '@angular/common';
import { Component, inject, linkedSignal, resource, signal } from '@angular/core';
import { IonButton, IonContent, IonHeader, IonSegment, IonSegmentButton } from '@ionic/angular';
import type { ViewWillEnter } from '@ionic/angular';

import {
  communityError,
  CommunityService,
  CONTENT_LABELS,
  type ContentReport,
  type ContentType,
  feedPage,
  type ModerationAction,
  type ModerationEntry,
} from '../../core/community.service';
import { ToastService } from '../../core/toast.service';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

type ModerationTab = ContentType | 'reports';

@Component({
  selector: 'app-admin-moderation',
  imports: [
    DatePipe,
    IonButton,
    IonContent,
    IonHeader,
    IonSegment,
    IonSegmentButton,
    SkeletonComponent,
    ToolbarComponent,
  ],
  templateUrl: './admin-moderation.page.html',
  styleUrl: '../../shared/community.scss',
})
export class AdminModerationPage implements ViewWillEnter {
  private readonly community = inject(CommunityService);
  private readonly toast = inject(ToastService);
  protected readonly labels = CONTENT_LABELS;
  protected readonly tabs: { id: ModerationTab; label: string }[] = [
    { id: 'reports', label: 'Reportes' },
    { id: 'review', label: 'Reseñas' },
    { id: 'post', label: 'Publicaciones' },
    { id: 'comment', label: 'Comentarios' },
  ];
  protected readonly tab = signal<ModerationTab>('reports');
  protected readonly busy = signal(false);
  protected readonly initial = resource({
    params: () => this.tab(),
    loader: async ({ params }) => feedPage(await this.load(params, 0)),
  });
  protected readonly page = linkedSignal(() => (this.initial.hasValue() ? this.initial.value() : feedPage([])));

  ionViewWillEnter(): void {
    this.initial.reload();
  }

  protected select(value: string | number | undefined): void {
    const tab = this.tabs.find(({ id }) => id === value);
    if (tab) this.tab.set(tab.id);
  }

  protected async more(): Promise<void> {
    const tab = this.tab();
    const { rows } = this.page();
    await this.run('No se pudo cargar más contenido.', async () => {
      const next = feedPage(await this.load(tab, rows.length));
      if (tab === this.tab()) this.page.set({ ...next, rows: [...rows, ...next.rows] });
    });
  }

  protected async manage(entry: ModerationEntry, action: ModerationAction): Promise<void> {
    await this.run('No se pudo actualizar el contenido.', async () => {
      if (action === 'delete' && !(await this.confirm(entry.target_type))) return;
      await this.community.manage(entry.target_type, entry.id, action);
      this.initial.reload();
      await this.toast.show('Contenido actualizado.');
    });
  }

  protected async resolve(report: ContentReport, action: 'hide' | 'delete' | 'dismiss'): Promise<void> {
    await this.run('No se pudo resolver el reporte.', async () => {
      if (action === 'delete' && !(await this.confirm(report.target_type))) return;
      await this.community.resolve(report.id, action);
      this.initial.reload();
      await this.toast.show('Reporte resuelto.');
    });
  }

  private load(tab: ModerationTab, offset: number): Promise<(ContentReport | ModerationEntry)[]> {
    return tab === 'reports' ? this.community.reports(offset) : this.community.moderation(tab, offset);
  }

  private confirm(type: ContentType): Promise<boolean> {
    return this.community.confirmDelete(
      type === 'post' ? '¿Quieres borrar esta publicación y todos sus comentarios?' : '¿Quieres borrar este contenido?',
    );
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
