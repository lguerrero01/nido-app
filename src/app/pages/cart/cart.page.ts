import { Component, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon, IonInput, IonTextarea, IonThumbnail } from '@ionic/angular';

import { CartService } from '../../core/cart.service';
import { OrdersService } from '../../core/orders.service';
import { ToastService } from '../../core/toast.service';
import { PaymentSelectorComponent } from '../../shared/payment-selector.component';
import { PriceComponent } from '../../shared/price.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-cart',
  imports: [
    IonHeader,
    IonContent,
    IonThumbnail,
    IonButton,
    IonIcon,
    IonInput,
    IonTextarea,
    FormsModule,
    RouterLink,
    ToolbarComponent,
    PriceComponent,
    PaymentSelectorComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Carrito" back="/tienda" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow">
        <h1 class="nido-section-title">Carrito</h1>
        @if (cart.items().length) {
          @for (i of cart.items(); track i.kind + ':' + i.id) {
            <article class="nido-card cart-row" animate.enter="nido-enter">
              @if (i.image) {
                <ion-thumbnail
                  ><img [src]="i.image" alt="" [attr.loading]="$index > 1 ? 'lazy' : null" decoding="async"
                /></ion-thumbnail>
              }
              <div class="cart-details">
                <h2>{{ i.name }}</h2>
                <span>{{ i.qty }} × </span><app-price [usd]="i.price_usd" />
              </div>
              <ion-button
                fill="clear"
                color="danger"
                [disabled]="busy()"
                (click)="cart.remove(i)"
                [attr.aria-label]="'Quitar del carrito: ' + i.name"
              >
                <ion-icon slot="icon-only" name="trash-outline" />
              </ion-button>
            </article>
          }
          <div class="nido-card cart-row total">
            <strong>Total estimado (envío incluido)</strong><app-price [usd]="cart.total()" />
          </div>
          <form class="nido-card" (ngSubmit)="confirm(payment)">
            <h2 class="nido-section-title">Datos de pago</h2>
            <p>Registra la referencia de tu pago. Revisaremos el pedido antes de confirmar el pago.</p>
            <app-payment-selector #payment [usd]="cart.total()" [disabled]="busy()" [requireRate]="true" />
            <div class="form-group">
              <ion-input
                mode="md"
                fill="outline"
                [label]="payment.referenceLabel()"
                labelPlacement="stacked"
                name="reference"
                [(ngModel)]="reference"
                [disabled]="busy()"
              />
            </div>
            <div class="form-group">
              <ion-textarea
                mode="md"
                fill="outline"
                label="Notas (opcional)"
                labelPlacement="stacked"
                name="notes"
                [(ngModel)]="notes"
                [disabled]="busy()"
              />
            </div>
            <ion-button type="submit" expand="block" [disabled]="busy() || !payment.payableKind() || !reference.trim()">
              {{ busy() ? 'Registrando pedido…' : 'Confirmar pedido' }}
            </ion-button>
          </form>
        } @else {
          <div class="nido-card nido-empty">
            <ion-icon name="cart-outline" aria-hidden="true" />
            <p>Tu carrito está vacío.</p>
            <ion-button routerLink="/tienda">Ir a la tienda</ion-button>
          </div>
        }
      </main>
    </ion-content>
  `,
  styles: `
    .cart-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .cart-details {
      flex: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .cart-details h2 {
      margin: 0 0 4px;
      font-size: 1rem;
    }
    .cart-details app-price {
      vertical-align: top;
    }
    ion-thumbnail img {
      aspect-ratio: 1;
      object-fit: cover;
      object-position: center;
    }
    ion-thumbnail {
      flex-shrink: 0;
      --border-radius: 8px;
    }
    ion-button[fill='clear'] {
      flex-shrink: 0;
    }
    .total {
      justify-content: space-between;
    }
  `,
})
export class CartPage {
  readonly cart = inject(CartService);
  private readonly orders = inject(OrdersService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly payment = viewChild(PaymentSelectorComponent);

  readonly busy = signal(false);
  reference = '';
  notes = '';

  ionViewWillEnter(): void {
    this.payment()?.reload();
  }

  async confirm(payment: PaymentSelectorComponent): Promise<void> {
    const items = this.cart.items();
    const kind = payment.payableKind();
    if (this.busy() || !items.length || !kind || !this.reference.trim()) return;

    this.busy.set(true);
    try {
      await this.orders.create(items, this.reference, kind, this.notes);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      let message = 'No se pudo registrar el pedido. Intenta de nuevo.';
      if (code === 'P0002') message = 'La tasa BCV no está disponible. Intenta más tarde.';
      if (code === '22023') message = 'Revisa los artículos del carrito y los datos de pago.';
      if (code === '42501') message = 'Inicia sesión para confirmar el pedido.';
      await this.toast.show(message, 2500);
      return;
    } finally {
      this.busy.set(false);
    }

    this.cart.clear();
    this.reference = '';
    this.notes = '';
    await this.toast.show('Pedido registrado. Tu pago queda pendiente de confirmación.', 2500);
    await this.router.navigate(['/pedidos']);
  }
}
