import { CurrencyPipe, DatePipe } from '@angular/common';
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
  AlertController,
} from '@ionic/angular';

import { AdminService } from '../../core/admin.service';
import type { AdminSubscription, SubscriptionStatus } from '../../core/models';
import { customerName } from '../../core/models';
import { paymentLabel } from '../../core/payment-methods.service';
import { ToastService } from '../../core/toast.service';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

const EMPTY_TEXT: Record<SubscriptionStatus, string> = {
  pending: 'No hay pagos para revisar. Cuando un miembro envíe su referencia, aparecerá acá.',
  active: 'Todavía no hay membresías activas.',
  expired: 'No hay membresías vencidas.',
  cancelled: 'No hay pagos rechazados.',
};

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
    SkeletonComponent,
    CurrencyPipe,
    DatePipe,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Membresías" back="/admin" /></ion-header>
    <ion-content>
      <div class="max-w">
        <ion-segment [value]="status()" (ionChange)="status.set($any($event.detail.value))">
          <ion-segment-button value="pending"><ion-label>Pendientes</ion-label></ion-segment-button>
          <ion-segment-button value="active"><ion-label>Activas</ion-label></ion-segment-button>
          <ion-segment-button value="cancelled"><ion-label>Rechazadas</ion-label></ion-segment-button>
        </ion-segment>
        @if (items.isLoading()) {
          <app-skeleton variant="row" [count]="3" style="--nido-skeleton-height: 110px" />
        } @else if (items.hasValue()) {
          <ion-list>
            @for (s of items.value(); track s.id) {
              <ion-item animate.enter="nido-enter">
                <ion-label class="ion-text-wrap">
                  <h2>{{ customerName(s.user) }} · {{ s.plan.name }} ({{ s.amount_usd | currency: 'USD' }})</h2>
                  <p>Referencia: {{ s.payment_reference || '—' }} · Tel: {{ s.user.phone || '—' }}</p>
                  @if (s.payment_method) {
                    <p>Método de pago: {{ paymentLabel(s.payment_method) }}</p>
                  }
                  <p>
                    Enviado el {{ s.created_at | date: 'short' }}
                    @if (s.starts_at) {
                      · Inicio {{ s.starts_at | date: 'mediumDate' }}
                    }
                    @if (s.ends_at) {
                      · Vence el {{ s.ends_at | date: 'mediumDate' }}
                    }
                  </p>
                  @if (s.cancel_at_period_end) {
                    <p>Renovación cancelada · Fin del acceso el {{ s.ends_at | date: 'dd/MM/yyyy' }}</p>
                  }
                  @if (s.status === 'pending') {
                    <div class="nido-actions">
                      <ion-button [disabled]="busy()" (click)="activate(s)">Activar</ion-button>
                      <ion-button fill="outline" color="tertiary" [disabled]="busy()" (click)="reject(s)"
                        >Rechazar</ion-button
                      >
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
})
export class AdminMembershipsPage {
  protected readonly paymentLabel = paymentLabel;
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly alert = inject(AlertController);

  readonly status = signal<SubscriptionStatus>('pending');
  readonly items = resource({ params: this.status, loader: ({ params }) => this.admin.subscriptions(params) });
  readonly emptyText = EMPTY_TEXT;
  readonly busy = signal(false);
  readonly customerName = customerName;

  activate(s: AdminSubscription): Promise<void> {
    return this.run(() => this.admin.activateSubscription(s.id), s, `Membresía de ${customerName(s.user)} activada.`);
  }

  async reject(s: AdminSubscription): Promise<void> {
    const confirm = await this.alert.create({
      header: 'Rechazar pago',
      message: `¿Rechazar el pago de ${customerName(s.user)} (referencia ${s.payment_reference || '—'})?`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Rechazar', role: 'confirm' },
      ],
    });
    await confirm.present();
    if ((await confirm.onDidDismiss()).role !== 'confirm') return;
    return this.run(() => this.admin.rejectSubscription(s.id), s, `Pago de ${customerName(s.user)} rechazado.`);
  }

  /** Ejecuta la acción y saca la fila de la lista (siempre deja de estar pendiente). */
  private async run(action: () => Promise<void>, s: AdminSubscription, ok: string): Promise<void> {
    this.busy.set(true);
    let message = ok;
    try {
      await action();
      this.items.update((xs) => xs?.filter((x) => x.id !== s.id));
    } catch {
      message = 'No se pudo guardar. Intenta de nuevo.';
    } finally {
      this.busy.set(false);
    }
    await this.toast.show(message, 2500);
  }
}
