import { DatePipe } from '@angular/common';
import { Component, inject, linkedSignal, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader } from '@ionic/angular';

import { NotificationsService } from '../../core/notifications.service';
import { ToastService } from '../../core/toast.service';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-notifications',
  imports: [DatePipe, IonButton, IonContent, IonHeader, RouterLink, SkeletonComponent, ToolbarComponent],
  template: `
    <ion-header><app-toolbar title="Notificaciones" back="/perfil" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow">
        <h1 class="nido-section-title">Notificaciones</h1>
        @if (items.hasValue()) {
          <div class="notifications">
            @for (item of items.value().rows; track item.id) {
              <article class="nido-card">
                <h2>{{ item.title }}</h2>
                <time [attr.datetime]="item.created_at">{{ item.created_at | date: 'short' }}</time>
                @if (!item.read_at) {
                  <strong> · Nueva</strong>
                }
                <p>{{ item.body }}</p>
                <div class="nido-actions">
                  <ion-button fill="outline" [routerLink]="item.url" (click)="!item.read_at && markRead(item.id)">
                    Ver detalle
                  </ion-button>
                  @if (!item.read_at) {
                    <ion-button fill="clear" [disabled]="reading().has(item.id)" (click)="markRead(item.id)">
                      Marcar como leída
                    </ion-button>
                  }
                </div>
              </article>
            } @empty {
              <p class="nido-empty">Todavía no tienes notificaciones.</p>
            }
          </div>
          @if (page() > 0 || items.value().hasMore) {
            <div class="nido-actions">
              <ion-button fill="outline" [disabled]="page() === 0" (click)="page.set(page() - 1)">Anterior</ion-button>
              <ion-button fill="outline" [disabled]="!items.value().hasMore" (click)="page.set(page() + 1)"
                >Siguiente</ion-button
              >
            </div>
          }
        } @else if (items.isLoading()) {
          <app-skeleton variant="card" [count]="3" label="Cargando notificaciones" />
        } @else if (items.error()) {
          <p role="alert">No se pudieron cargar las notificaciones.</p>
          <ion-button fill="outline" (click)="items.reload()">Reintentar</ion-button>
        }
      </main>
    </ion-content>
  `,
  styles: `
    .notifications {
      display: grid;
      gap: 12px;
    }
  `,
})
export class NotificationsPage {
  private readonly notifications = inject(NotificationsService);
  private readonly toast = inject(ToastService);
  protected readonly page = linkedSignal({ source: this.notifications.userId, computation: () => 0 });
  protected readonly reading = signal(new Set<string>());
  protected readonly items = resource({
    params: () => {
      const userId = this.notifications.userId();
      return userId ? { userId, page: this.page(), revision: this.notifications.revision() } : undefined;
    },
    loader: ({ params, abortSignal }) => this.notifications.list(params.userId, params.page, abortSignal),
  });

  ionViewWillEnter(): void {
    this.notifications.refresh();
  }

  protected async markRead(id: string): Promise<void> {
    if (this.reading().has(id)) return;
    this.reading.update((ids) => new Set(ids).add(id));
    try {
      await this.notifications.markRead(id);
    } catch {
      await this.toast.show('No se pudo marcar la notificación como leída.');
    } finally {
      this.reading.update((ids) => {
        const next = new Set(ids);
        next.delete(id);
        return next;
      });
    }
  }
}
