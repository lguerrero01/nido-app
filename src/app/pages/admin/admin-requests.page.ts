import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonText,
  ToastController,
} from '@ionic/angular';

import { AdminService } from '../../core/admin.service';
import type { AdminServiceRequest, RequestStatus } from '../../core/models';
import { customerName, serviceTitle } from '../../core/models';
import { ToolbarComponent } from '../../shared/toolbar.component';

const NEXT: Partial<Record<RequestStatus, { status: RequestStatus; label: string }>> = {
  pending: { status: 'in_progress', label: 'Atender' },
  in_progress: { status: 'done', label: 'Terminar' },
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
    IonText,
    DatePipe,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Solicitudes" back="/admin" /></ion-header>
    <ion-content>
      <div class="max-w">
        <ion-segment [value]="status()" (ionChange)="load($any($event.detail.value))">
          <ion-segment-button value="pending"><ion-label>Nuevas</ion-label></ion-segment-button>
          <ion-segment-button value="in_progress"><ion-label>En curso</ion-label></ion-segment-button>
          <ion-segment-button value="done"><ion-label>Terminadas</ion-label></ion-segment-button>
        </ion-segment>
        <ion-list>
          @for (r of items(); track r.id) {
            <ion-item>
              <ion-label class="ion-text-wrap">
                <h2>{{ serviceTitle(r.type) }} · {{ customerName(r.user) }}</h2>
                <p>Tel: {{ r.user.phone || '—' }} · {{ r.created_at | date: 'short' }}</p>
                <p class="message">{{ r.message }}</p>
              </ion-label>
              @if (next[r.status]; as n) {
                <ion-button slot="end" [disabled]="busy()" (click)="advance(r, n.status)">{{ n.label }}</ion-button>
              }
            </ion-item>
          } @empty {
            <ion-text color="medium"><p class="ion-padding">No hay solicitudes en este estado.</p></ion-text>
          }
        </ion-list>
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
  private readonly toast = inject(ToastController);

  readonly next = NEXT;
  readonly status = signal<RequestStatus>('pending');
  readonly items = signal<AdminServiceRequest[]>([]);
  readonly busy = signal(false);
  readonly customerName = customerName;
  readonly serviceTitle = serviceTitle;

  constructor() {
    this.load('pending');
  }

  async load(status: RequestStatus): Promise<void> {
    this.status.set(status);
    this.items.set(await this.admin.serviceRequests(status));
  }

  async advance(r: AdminServiceRequest, status: RequestStatus): Promise<void> {
    this.busy.set(true);
    try {
      await this.admin.setRequestStatus(r.id, status);
      this.items.update((xs) => xs.filter((x) => x.id !== r.id));
    } catch {
      const t = await this.toast.create({ message: 'No se pudo guardar. Intenta de nuevo.', duration: 2500 });
      await t.present();
    } finally {
      this.busy.set(false);
    }
  }
}
