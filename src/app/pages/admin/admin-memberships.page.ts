import { CurrencyPipe, DatePipe } from '@angular/common';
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
import type { AdminSubscription, SubscriptionStatus } from '../../core/models';
import { customerName } from '../../core/models';
import { ToolbarComponent } from '../../shared/toolbar.component';

/** Pagos de membresía: el admin revisa la referencia y activa o rechaza. */
@Component({
  selector: 'app-admin-memberships',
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
    CurrencyPipe,
    DatePipe,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Membresías" back="/admin" /></ion-header>
    <ion-content>
      <div class="max-w">
        <ion-segment [value]="status()" (ionChange)="load($any($event.detail.value))">
          <ion-segment-button value="pending"><ion-label>Pendientes</ion-label></ion-segment-button>
          <ion-segment-button value="active"><ion-label>Activas</ion-label></ion-segment-button>
          <ion-segment-button value="cancelled"><ion-label>Rechazadas</ion-label></ion-segment-button>
        </ion-segment>
        <ion-list>
          @for (s of items(); track s.id) {
            <ion-item>
              <ion-label>
                <h2>{{ customerName(s.user) }} · {{ s.plan.name }} ({{ s.amount_usd | currency: 'USD' }})</h2>
                <p>Referencia: {{ s.payment_reference || '—' }} · Tel: {{ s.user.phone || '—' }}</p>
                <p>
                  Enviado el {{ s.created_at | date: 'short' }}
                  @if (s.ends_at) {
                    · Vence el {{ s.ends_at | date: 'mediumDate' }}
                  }
                </p>
              </ion-label>
              @if (s.status === 'pending') {
                <ion-button slot="end" [disabled]="busy()" (click)="activate(s)">Activar</ion-button>
                <ion-button slot="end" fill="outline" color="danger" [disabled]="busy()" (click)="reject(s)"
                  >Rechazar</ion-button
                >
              }
            </ion-item>
          } @empty {
            <ion-text color="medium"><p class="ion-padding">No hay membresías en este estado.</p></ion-text>
          }
        </ion-list>
      </div>
    </ion-content>
  `,
})
export class AdminMembershipsPage {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastController);

  readonly status = signal<SubscriptionStatus>('pending');
  readonly items = signal<AdminSubscription[]>([]);
  readonly busy = signal(false);
  readonly customerName = customerName;

  constructor() {
    this.load('pending');
  }

  async load(status: SubscriptionStatus): Promise<void> {
    this.status.set(status);
    this.items.set(await this.admin.subscriptions(status));
  }

  activate(s: AdminSubscription): Promise<void> {
    return this.run(() => this.admin.activateSubscription(s.id), s, `Membresía de ${customerName(s.user)} activada.`);
  }

  reject(s: AdminSubscription): Promise<void> {
    return this.run(() => this.admin.rejectSubscription(s.id), s, `Pago de ${customerName(s.user)} rechazado.`);
  }

  /** Ejecuta la acción y saca la fila de la lista (siempre deja de estar pendiente). */
  private async run(action: () => Promise<void>, s: AdminSubscription, ok: string): Promise<void> {
    this.busy.set(true);
    let message = ok;
    try {
      await action();
      this.items.update((xs) => xs.filter((x) => x.id !== s.id));
    } catch {
      message = 'No se pudo guardar. Intenta de nuevo.';
    } finally {
      this.busy.set(false);
    }
    const t = await this.toast.create({ message, duration: 2500 });
    await t.present();
  }
}
