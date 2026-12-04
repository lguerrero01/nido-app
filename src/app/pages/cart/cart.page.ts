import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon, IonThumbnail } from '@ionic/angular';

import { CartService } from '../../core/cart.service';
import { PriceComponent } from '../../shared/price.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-cart',
  imports: [IonHeader, IonContent, IonThumbnail, IonButton, IonIcon, RouterLink, ToolbarComponent, PriceComponent],
  template: `
    <ion-header><app-toolbar title="Carrito" back="/tienda" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow">
        <h1 class="nido-section-title">Carrito</h1>
        @if (cart.items().length) {
          @for (i of cart.items(); track i.kind + i.id) {
            <article class="nido-card cart-row">
              @if (i.image) {
                <ion-thumbnail><img [src]="i.image" alt="" /></ion-thumbnail>
              }
              <div class="cart-details">
                <h2>{{ i.name }}</h2>
                <span>{{ i.qty }} × </span><app-price [usd]="i.price_usd" />
              </div>
              <ion-button
                fill="clear"
                color="danger"
                (click)="cart.remove(i)"
                [attr.aria-label]="'Quitar del carrito: ' + i.name"
              >
                <ion-icon slot="icon-only" name="trash-outline" />
              </ion-button>
            </article>
          }
          <div class="nido-card cart-row total">
            <strong>Total (envío incluido)</strong><app-price [usd]="cart.total()" />
          </div>
          <!-- TODO: checkout -> crear orders/order_items en Supabase y pago. -->
          <ion-button expand="block" disabled>Finalizar compra (próximamente)</ion-button>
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
}
