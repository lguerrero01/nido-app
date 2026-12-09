import { DatePipe } from '@angular/common';
import { Component, inject, resource, signal } from '@angular/core';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
} from '@ionic/angular';

import { AdminService } from '../../core/admin.service';
import type { AdminServiceRequest, RequestStatus } from '../../core/models';
import { customerName, serviceTitle } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

const NEXT: Partial<Record<RequestStatus, { status: RequestStatus; label: string }>> = {
  pending: { status: 'in_progress', label: 'Atender' },
  in_progress: { status: 'done', label: 'Terminar' },
};

const EMPTY_TEXT: Record<RequestStatus, string> = {
  pending: 'No hay solicitudes nuevas. Las que envíen los miembros aparecerán acá.',
  in_progress: 'No hay solicitudes en curso.',
  done: 'Todavía no se terminó ninguna solicitud.',
};

/** Solicitudes de asesoría, visitas, despachos y veterinaria. */
@Component({
  selector: 'app-admin-requests',
  imports: [
    IonHeader,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonList,
    IonItem,
    IonLabel,
    IonButton,
    SkeletonComponent,
    DatePipe,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Solicitudes" back="/admin" /></ion-header>
    <ion-content>
      <div class="max-w">
        <ion-segment [value]="status()" (ionChange)="status.set($any($event.detail.value))">
          <ion-segment-button value="pending"><ion-label>Nuevas</ion-label></ion-segment-button>
          <ion-segment-button value="in_progress"><ion-label>En curso</ion-label></ion-segment-button>
          <ion-segment-button value="done"><ion-label>Terminadas</ion-label></ion-segment-button>
        </ion-segment>
        @if (items.isLoading()) {
          <app-skeleton variant="row" [count]="3" style="--nido-skeleton-height: 110px" />
        } @else if (items.hasValue()) {
          <ion-list>
            @for (r of items.value(); track r.id) {
              <ion-item animate.enter="nido-enter">
                <ion-label class="ion-text-wrap">
                  <h2>{{ serviceTitle(r.type) }} · {{ customerName(r.user) }}</h2>
                  <p>Tel: {{ r.user.phone || '—' }} · {{ r.created_at | date: 'short' }}</p>
                  <p class="message">{{ r.message }}</p>
                  @if (next[r.status]; as n) {
                    <div class="nido-actions">
                      <ion-button [disabled]="busy()" (click)="advance(r, n.status)">{{ n.label }}</ion-button>
                    </div>
                  }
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
      color: var(--ion-text-color);
    }
  `,
})
export class AdminRequestsPage {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);

  readonly next = NEXT;
  readonly status = signal<RequestStatus>('pending');
  readonly items = resource({ params: this.status, loader: ({ params }) => this.admin.serviceRequests(params) });
  readonly emptyText = EMPTY_TEXT;
  readonly busy = signal(false);
  readonly customerName = customerName;
  readonly serviceTitle = serviceTitle;

  async advance(r: AdminServiceRequest, status: RequestStatus): Promise<void> {
    this.busy.set(true);
    try {
      await this.admin.setRequestStatus(r.id, status);
      this.items.update((xs) => xs?.filter((x) => x.id !== r.id));
    } catch {
      await this.toast.show('No se pudo guardar. Intenta de nuevo.', 2500);
    } finally {
      this.busy.set(false);
    }
  }
}
