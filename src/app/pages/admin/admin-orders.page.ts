import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, resource, signal } from '@angular/core';
import {
  AlertController,
  IonButton,
  IonChip,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
} from '@ionic/angular';

import { customerName } from '../../core/models';
import { ORDER_STATUS, OrdersService } from '../../core/orders.service';
import type { AdminOrder, OrderStatus } from '../../core/orders.service';
import { paymentLabel } from '../../core/payment-methods.service';
import { ToastService } from '../../core/toast.service';
import { OrderDeliveryComponent } from '../../shared/order-delivery.component';
import { OrderItemsComponent } from '../../shared/order-items.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

type AdminStatus = Exclude<OrderStatus, 'recibido'>;

const NEXT: Partial<Record<OrderStatus, { status: AdminStatus; label: string }>> = {
  pendiente: { status: 'pagado', label: 'Confirmar pago' },
  pagado: { status: 'enviado', label: 'Marcar como enviado' },
  enviado: { status: 'entregado', label: 'Marcar como entregado' },
};

@Component({
  selector: 'app-admin-orders',
  imports: [
    IonHeader,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonList,
    IonItem,
    IonLabel,
    IonButton,
    IonChip,
    SkeletonComponent,
    OrderItemsComponent,
    OrderDeliveryComponent,
    CurrencyPipe,
    DatePipe,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Pedidos" back="/admin" /></ion-header>
    <ion-content>
      <div class="max-w">
        <ion-segment scrollable [value]="status()" (ionChange)="status.set($any($event.detail.value))">
          @for (state of statuses; track state) {
            <ion-segment-button [value]="state"
              ><ion-label>{{ labels[state] }}</ion-label></ion-segment-button
            >
          }
        </ion-segment>
        @if (orders.isLoading()) {
          <app-skeleton variant="row" [count]="3" style="--nido-skeleton-height: 148px" />
        } @else if (orders.hasValue()) {
          <ion-list>
            @for (order of orders.value(); track order.id) {
              <ion-item animate.enter="nido-enter">
                <ion-label class="ion-text-wrap">
                  <h2>{{ customerName(order.user) }} · {{ order.total_usd | currency: 'USD' }}</h2>
                  <p>
                    {{ order.created_at | date: 'short' }}
                    @if (order.total_bs !== null) {
                      · {{ order.total_bs | currency: 'VES' : 'Bs. ' }}
                    }
                  </p>
                  <p>Referencia: {{ order.payment_reference || '—' }} · {{ paymentLabel(order.payment_method) }}</p>
                  @if (order.notes) {
                    <p>Notas: {{ order.notes }}</p>
                  }
                  @if (order.status === 'recibido') {
                    <ion-chip color="success">{{ labels.recibido }}</ion-chip>
                  }
                  <app-order-delivery [order]="order" />
                  <app-order-items [items]="order.items" />
                  @if (next[order.status]; as action) {
                    <div class="nido-actions">
                      <ion-button [disabled]="busy()" (click)="advance(order, action.status)">
                        {{ action.label }}
                      </ion-button>
                      @if (order.status === 'pendiente' || order.status === 'pagado') {
                        <ion-button fill="outline" color="tertiary" [disabled]="busy()" (click)="cancel(order)">
                          Cancelar pedido
                        </ion-button>
                      }
                    </div>
                  }
                </ion-label>
              </ion-item>
            } @empty {
              <p class="nido-empty">No hay pedidos con este estado.</p>
            }
          </ion-list>
        } @else {
          <p class="nido-empty">No se pudieron cargar los pedidos. Vuelve a intentarlo en un momento.</p>
        }
      </div>
    </ion-content>
  `,
})
export class AdminOrdersPage {
  protected readonly paymentLabel = paymentLabel;
  private readonly service = inject(OrdersService);
  private readonly toast = inject(ToastService);
  private readonly alert = inject(AlertController);

  readonly labels = ORDER_STATUS;
  readonly statuses = Object.keys(ORDER_STATUS) as OrderStatus[];
  readonly next = NEXT;
  readonly customerName = customerName;
  readonly status = signal<OrderStatus>('pendiente');
  readonly busy = signal(false);
  readonly orders = resource({ params: this.status, loader: ({ params }) => this.service.adminOrders(params) });

  ionViewWillEnter(): void {
    this.orders.reload();
  }

  async advance(order: AdminOrder, status: AdminStatus): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    let message = 'Estado del pedido actualizado.';
    try {
      await this.service.changeStatus(order, status);
    } catch {
      message = 'No se pudo actualizar el pedido. Revisa su estado e intenta de nuevo.';
    } finally {
      this.orders.reload();
      this.busy.set(false);
    }
    await this.toast.show(message, 2500);
  }

  async cancel(order: AdminOrder): Promise<void> {
    const confirm = await this.alert.create({
      header: 'Cancelar pedido',
      message: '¿Quieres cancelar este pedido?',
      buttons: [
        { text: 'Volver', role: 'cancel' },
        { text: 'Cancelar pedido', role: 'confirm' },
      ],
    });
    await confirm.present();
    if ((await confirm.onDidDismiss()).role === 'confirm') await this.advance(order, 'cancelado');
  }
}
