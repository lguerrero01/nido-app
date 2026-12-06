import { DatePipe } from '@angular/common';
import { Component, inject, linkedSignal, resource, signal } from '@angular/core';
import { IonButton, IonContent, IonHeader } from '@ionic/angular';
import type { ViewWillEnter } from '@ionic/angular';

import { AnnouncementsService } from '../../core/announcements.service';
import { feedPage } from '../../core/community.service';
import { ToastService } from '../../core/toast.service';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-announcements',
  imports: [DatePipe, IonButton, IonContent, IonHeader, SkeletonComponent, ToolbarComponent],
  template: `
    <ion-header><app-toolbar title="Novedades" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow nido-community">
        <h1 class="nido-section-title">Novedades</h1>
        @if (initial.isLoading()) {
          <app-skeleton variant="card" [count]="2" label="Cargando comunicados" />
        } @else if (initial.error()) {
          <p role="alert">No se pudieron cargar los comunicados.</p>
          <ion-button fill="outline" (click)="initial.reload()">Reintentar</ion-button>
        } @else {
          @for (article of page().rows; track article.id) {
            <article class="nido-card" animate.enter="nido-enter">
              <h2 class="nido-section-title">{{ article.title }}</h2>
              <p class="nido-community-meta">
                @if (article.pinned) {
                  <strong>Fijado</strong>
                }
                <time [attr.datetime]="article.created_at">{{
                  article.created_at | date: 'longDate' : undefined : 'es'
                }}</time>
              </p>
              @if (article.image_url) {
                <img class="nido-community-image" [src]="article.image_url" alt="" loading="lazy" decoding="async" />
              }
              <p class="nido-community-body">{{ article.body }}</p>
            </article>
          } @empty {
            <p class="nido-empty">Todavía no hay comunicados.</p>
          }
          @if (page().hasMore) {
            <ion-button fill="outline" [disabled]="loadingMore()" (click)="more()">Ver más</ion-button>
          }
        }
      </main>
    </ion-content>
  `,
  styleUrl: '../../shared/community.scss',
})
export class AnnouncementsPage implements ViewWillEnter {
  private readonly announcements = inject(AnnouncementsService);
  private readonly toast = inject(ToastService);
  protected readonly initial = resource({ loader: async () => feedPage(await this.announcements.list()) });
  protected readonly page = linkedSignal(() => (this.initial.hasValue() ? this.initial.value() : feedPage([])));
  protected readonly loadingMore = signal(false);

  ionViewWillEnter(): void {
    this.announcements.visit();
    this.initial.reload();
  }

  protected async more(): Promise<void> {
    if (this.loadingMore()) return;
    const { rows } = this.page();
    this.loadingMore.set(true);
    try {
      const next = feedPage(await this.announcements.list(true, rows.length));
      this.page.set({ ...next, rows: [...rows, ...next.rows] });
    } catch {
      await this.toast.show('No se pudieron cargar más comunicados.');
    } finally {
      this.loadingMore.set(false);
    }
  }
}
