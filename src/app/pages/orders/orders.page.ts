import { DatePipe } from '@angular/common';
import { Component, effect, inject, resource, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AlertController, IonButton, IonChip, IonContent, IonHeader } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { OrderNotificationsService } from '../../core/order-notifications.service';
import type { Order } from '../../core/orders.service';
import { ORDER_STATUS, orderNumber, OrdersService } from '../../core/orders.service';
import { paymentLabel } from '../../core/payment-methods.service';
import { ToastService } from '../../core/toast.service';
import { OrderDeliveryComponent } from '../../shared/order-delivery.component';
import { OrderItemsComponent } from '../../shared/order-items.component';
import { PriceComponent } from '../../shared/price.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-orders',
  imports: [
    IonHeader,
    IonContent,
    IonChip,
    IonButton,
    RouterLink,
    OrderDeliveryComponent,
    DatePipe,
    SkeletonComponent,
    OrderItemsComponent,
    PriceComponent,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Mis pedidos" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow">
        <h1 class="nido-section-title">Mis pedidos</h1>
        @if (orders.isLoading()) {
          <app-skeleton variant="card" [count]="2" style="--nido-skeleton-height: 154px" />
        } @else if (orders.hasValue()) {
          @for (order of orders.value(); track order.id) {
            <article animate.enter="nido-enter" class="nido-card">
              <header class="summary">
                <div>
                  <strong>Pedido {{ orderNumber(order.id) }}</strong>
                  @if (updatedOrders().has(order.id)) {
                    <span class="order-notification-badge">Actualizado</span>
                  }
                  <time [attr.datetime]="order.created_at">{{ order.created_at | date: 'short' }}</time>
                  <ion-chip [color]="order.status === 'recibido' ? 'success' : undefined">{{
                    labels[order.status]
                  }}</ion-chip>
                </div>
                <app-price [usd]="order.total_usd" [bs]="order.total_bs" />
              </header>
              @if (order.payment_method) {
                <p>Método de pago: {{ paymentLabel(order.payment_method) }}</p>
              }
              @if (order.payment_method === 'efectivo') {
                @if (order.payment_received_at) {
                  <p>Pago recibido el {{ order.payment_received_at | date: 'short' }}</p>
                } @else if (order.status === 'pendiente') {
                  @if (order.buyer_paid_at) {
                    <p>
                      Marcaste como pagado el {{ order.buyer_paid_at | date: 'short' }}. Esperando confirmación de Nido.
                    </p>
                  } @else {
                    <ion-button [disabled]="confirming()" (click)="confirm(order, 'pago')"
                      >Marcar como pagado</ion-button
                    >
                  }
                }
              }
              <app-order-delivery [order]="order" />
              <app-order-items [items]="order.items" [canReview]="order.status === 'recibido'" />
              @if (order.status === 'entregado') {
                <div class="nido-receipt">
                  <p>Confirma que recibiste tu pedido</p>
                  <ion-button [disabled]="confirming()" (click)="confirm(order, 'recepcion')">Lo recibí</ion-button>
                  <p>¿No lo recibiste? <a routerLink="/contacto">Comunícate con soporte</a></p>
                </div>
              }
            </article>
          } @empty {
            <p class="nido-card nido-empty">Todavía no tienes pedidos.</p>
          }
        } @else {
          <p class="nido-card nido-empty">No se pudieron cargar tus pedidos. Vuelve a intentarlo en un momento.</p>
        }
      </main>
    </ion-content>
  `,
  styles: `
    .summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 8px;
    }
    .summary time {
      display: block;
    }
    .summary .order-notification-badge {
      margin-inline-start: 6px;
    }
  `,
})
export class OrdersPage {
  private readonly auth = inject(AuthService);
  private readonly service = inject(OrdersService);
  private readonly notifications = inject(OrderNotificationsService);
  private readonly alert = inject(AlertController);
  private readonly toast = inject(ToastService);
  private readonly visible = signal(false);
  private readonly notificationRefresh = signal(0);
  protected readonly confirming = signal(false);
  protected readonly updatedOrders = signal(new Set<string>());
  protected readonly orderNumber = orderNumber;

  readonly labels = ORDER_STATUS;
  protected readonly paymentLabel = paymentLabel;
  readonly orders = resource({
    params: () => {
      const userId = this.auth.session()?.user.id;
      return userId ? { userId, refresh: this.notificationRefresh() } : undefined;
    },
    loader: ({ params }) => this.service.mine(params.userId),
  });

  constructor() {
    effect(() => {
      if (!this.visible()) return;
      const unread = this.notifications.unread();
      if (!unread.length) return;

      untracked(() => {
        this.updatedOrders.update((ids) => new Set([...ids, ...unread.map(({ order_id }) => order_id)]));
        this.notificationRefresh.update((refresh) => refresh + 1);
        void this.notifications.markAllRead().catch(() => {
          void this.toast.show('No se pudieron marcar los avisos como leídos.');
        });
      });
    });
  }

  protected async confirm(order: Order, action: 'pago' | 'recepcion'): Promise<void> {
    const payment = action === 'pago';
    if (this.confirming()) return;
    this.confirming.set(true);
    try {
      const alert = await this.alert.create({
        header: payment ? 'Marcar como pagado' : 'Confirmar recepción',
        message: payment ? '¿Ya entregaste el pago?' : '¿Recibiste tu pedido?',
        buttons: [
          { text: 'Volver', role: 'cancel' },
          { text: payment ? 'Marcar como pagado' : 'Lo recibí', role: 'confirm' },
        ],
      });
      await alert.present();
      if ((await alert.onDidDismiss()).role !== 'confirm') return;
      if (payment) await this.service.markPaid(order.id);
      else await this.service.confirmReceived(order.id);
      this.orders.reload();
      await this.toast.show(payment ? 'Pago registrado. Esperando confirmación de Nido.' : 'Recepción confirmada.');
    } catch {
      this.orders.reload();
      await this.toast.show(
        payment
          ? 'No se pudo registrar el pago. Revisa el estado del pedido e intenta de nuevo.'
          : 'No se pudo confirmar la recepción. Revisa el estado del pedido e intenta de nuevo.',
      );
    } finally {
      this.confirming.set(false);
    }
  }

  ionViewWillEnter(): void {
    this.updatedOrders.set(new Set<string>());
    this.visible.set(true);
    this.orders.reload();
  }

  ionViewWillLeave(): void {
    this.visible.set(false);
  }
}
