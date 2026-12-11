import { DatePipe } from '@angular/common';
import { Component, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
} from '@ionic/angular';

import { AdminService } from '../../core/admin.service';
import type { RequestStatus } from '../../core/models';
import { customerName, serviceTitle } from '../../core/models';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

const EMPTY_TEXT: Record<RequestStatus, string> = {
  pending: 'No hay solicitudes nuevas.',
  in_progress: 'No hay solicitudes en curso.',
  done: 'Todavía no hay solicitudes resueltas.',
};

/** Solicitudes de asesoría, visitas, despachos y veterinaria. */
@Component({
  selector: 'app-admin-requests',
  imports: [
    IonHeader,
    IonContent,
    IonIcon,
    IonSegment,
    IonSegmentButton,
    IonList,
    IonItem,
    IonLabel,
    RouterLink,
    SkeletonComponent,
    DatePipe,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Solicitudes" back="/admin" /></ion-header>
    <ion-content>
      <div class="max-w narrow">
        <ion-segment [value]="status()" (ionChange)="status.set($any($event.detail.value))">
          <ion-segment-button value="pending"><ion-label>Nuevas</ion-label></ion-segment-button>
          <ion-segment-button value="in_progress"><ion-label>En curso</ion-label></ion-segment-button>
          <ion-segment-button value="done"><ion-label>Resueltas</ion-label></ion-segment-button>
        </ion-segment>
        @if (items.isLoading()) {
          <app-skeleton variant="row" [count]="3" style="--nido-skeleton-height: 110px" />
        } @else if (items.hasValue()) {
          <ion-list>
            @for (r of items.value(); track r.id) {
              <ion-item [routerLink]="['/admin/solicitudes', r.id]" [detail]="true" animate.enter="nido-enter">
                <ion-icon slot="start" name="chatbubbles-outline" color="primary" aria-hidden="true" />
                <ion-label class="ion-text-wrap">
                  <h2>{{ serviceTitle(r.type) }} · {{ customerName(r.user) }}</h2>
                  <p>Tel: {{ r.user.phone || '—' }} · {{ r.created_at | date: 'short' }}</p>
                  <p class="message">{{ r.message }}</p>
                </ion-label>
              </ion-item>
            } @empty {
              <p class="nido-empty">{{ emptyText[status()] }}</p>
            }
          </ion-list>
        } @else {
          <p class="nido-empty">No se pudo cargar la lista. Vuelve a intentarlo en un momento.</p>
        }
      </div>
    </ion-content>
  `,
  styles: `
    .message {
      white-space: pre-line;
      overflow-wrap: anywhere;
      color: var(--ion-text-color);
    }
  `,
})
export class AdminRequestsPage {
  private readonly admin = inject(AdminService);

  readonly status = signal<RequestStatus>('pending');
  readonly items = resource({ params: this.status, loader: ({ params }) => this.admin.serviceRequests(params) });
  readonly emptyText = EMPTY_TEXT;
  readonly customerName = customerName;
  readonly serviceTitle = serviceTitle;

  ionViewWillEnter(): void {
    this.items.reload();
  }
}
