import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonThumbnail,
} from '@ionic/angular';

import { CartService } from '../../core/cart.service';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-cart',
  imports: [
    IonHeader,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
    IonThumbnail,
    IonButton,
    IonIcon,
    CurrencyPipe,
    RouterLink,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Carrito" back="/tienda" /></ion-header>
    <ion-content>
      <div class="max-w">
        @if (cart.items().length) {
          <ion-list>
            @for (i of cart.items(); track i.kind + i.id) {
              <ion-item>
                @if (i.image) {
                  <ion-thumbnail slot="start"><img [src]="i.image" [alt]="i.name" /></ion-thumbnail>
                }
                <ion-label
                  >{{ i.name }}
                  <p>{{ i.qty }} × {{ i.price_usd | currency: 'USD' }}</p></ion-label
                >
                <ion-button fill="clear" color="danger" (click)="cart.remove(i)" aria-label="Quitar">
                  <ion-icon slot="icon-only" name="trash-outline"></ion-icon>
                </ion-button>
              </ion-item>
            }
            <ion-item lines="none">
              <ion-label><b>Total (envío incluido)</b></ion-label>
              <ion-note slot="end" color="primary"
                ><b>{{ cart.total() | currency: 'USD' }}</b></ion-note
              >
            </ion-item>
          </ion-list>
          <!-- TODO: checkout -> crear orders/order_items en Supabase y pago. -->
          <ion-button class="ion-margin" expand="block" disabled>Finalizar compra (próximamente)</ion-button>
        } @else {
          <p class="ion-padding ion-text-center">Tu carrito está vacío.</p>
          <ion-button class="ion-margin" expand="block" routerLink="/tienda">Ir a la tienda</ion-button>
        }
      </div>
    </ion-content>
  `,
})
export class CartPage {
  readonly cart = inject(CartService);
}
