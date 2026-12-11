import { DatePipe } from '@angular/common';
import { Component, inject, linkedSignal, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon, IonItem, IonLabel, IonList } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { serviceTitle } from '../../core/models';
import { ServiceRequestsService } from '../../core/service-requests.service';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

import { REQUEST_STATUS_LABEL } from './request-status';

@Component({
  selector: 'app-my-requests',
  imports: [
    DatePipe,
    RouterLink,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    SkeletonComponent,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Mis solicitudes" back="/perfil" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow">
        @if (items.hasValue()) {
          <ion-list class="nido-card">
            @for (request of items.value().rows; track request.id) {
              <ion-item [routerLink]="['/servicios/solicitudes', request.id]" [detail]="true">
                <ion-icon slot="start" name="chatbubbles-outline" color="primary" aria-hidden="true" />
                <ion-label class="ion-text-wrap">
                  <h2>{{ serviceTitle(request.type) }}</h2>
                  <p>{{ request.created_at | date: 'short' }}</p>
                  <span class="request-status" [class]="request.status">{{ statusLabel[request.status] }}</span>
                </ion-label>
              </ion-item>
            } @empty {
              <p class="nido-empty">Todavía no tienes solicitudes.</p>
            }
          </ion-list>
          @if (page() > 0 || items.value().hasMore) {
            <div class="nido-actions">
              <ion-button fill="outline" [disabled]="page() === 0" (click)="page.set(page() - 1)">Anterior</ion-button>
              <ion-button fill="outline" [disabled]="!items.value().hasMore" (click)="page.set(page() + 1)">
                Siguiente
              </ion-button>
            </div>
          }
        } @else if (items.isLoading()) {
          <app-skeleton variant="row" [count]="3" label="Cargando solicitudes" />
        } @else if (items.error()) {
          <p role="alert">No se pudieron cargar tus solicitudes.</p>
          <ion-button fill="outline" (click)="items.reload()">Reintentar</ion-button>
        }
      </main>
    </ion-content>
  `,
  styleUrl: './request-status.scss',
})
export class MyRequestsPage {
  private readonly auth = inject(AuthService);
  private readonly requests = inject(ServiceRequestsService);
  protected readonly page = linkedSignal({ source: () => this.auth.session()?.user.id, computation: () => 0 });
  protected readonly serviceTitle = serviceTitle;
  protected readonly statusLabel = REQUEST_STATUS_LABEL;
  protected readonly items = resource({
    params: () => {
      const userId = this.auth.session()?.user.id;
      return userId ? { userId, page: this.page() } : undefined;
    },
    loader: ({ params, abortSignal }) => this.requests.list(params.userId, params.page, abortSignal),
  });

  ionViewWillEnter(): void {
    this.items.reload();
  }
}
