import { DatePipe } from '@angular/common';
import { Component, inject, resource } from '@angular/core';
import { IonChip, IonContent, IonHeader } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { ORDER_STATUS, OrdersService } from '../../core/orders.service';
import { paymentLabel } from '../../core/payment-methods.service';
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
                  <time [attr.datetime]="order.created_at">{{ order.created_at | date: 'short' }}</time>
                  <ion-chip>{{ labels[order.status] }}</ion-chip>
                </div>
                <app-price [usd]="order.total_usd" [bs]="order.total_bs" />
              </header>
              @if (order.payment_method) {
                <p>Método de pago: {{ paymentLabel(order.payment_method) }}</p>
              }
              <app-order-items [items]="order.items" />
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
  `,
})
export class OrdersPage {
  private readonly auth = inject(AuthService);
  private readonly service = inject(OrdersService);

  readonly labels = ORDER_STATUS;
  protected readonly paymentLabel = paymentLabel;
  readonly orders = resource({
    params: () => this.auth.session()?.user.id,
    loader: ({ params }) => this.service.mine(params),
  });

  ionViewWillEnter(): void {
    this.orders.reload();
  }
}
