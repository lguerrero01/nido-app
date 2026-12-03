import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonIcon,
  IonMenuButton,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { CartService } from '../core/cart.service';

/** Barra superior común: menú (o volver), título y carrito. Usar dentro de <ion-header>. */
@Component({
  selector: 'app-toolbar',
  imports: [IonToolbar, IonButtons, IonMenuButton, IonBackButton, IonTitle, IonButton, IonIcon, IonBadge, RouterLink],
  template: `
    <ion-toolbar>
      <ion-buttons slot="start">
        @if (back()) {
          <ion-back-button [defaultHref]="back()"></ion-back-button>
        } @else {
          <ion-menu-button></ion-menu-button>
        }
      </ion-buttons>
      <ion-title>{{ title() }}</ion-title>
      <ion-buttons slot="end">
        <ion-button routerLink="/carrito" aria-label="Carrito">
          <ion-icon slot="icon-only" name="cart-outline"></ion-icon>
          @if (cart.count()) {
            <ion-badge color="secondary">{{ cart.count() }}</ion-badge>
          }
        </ion-button>
      </ion-buttons>
    </ion-toolbar>
  `,
  styles: `
    ion-badge {
      position: absolute;
      top: 0;
      right: 0;
      font-size: 10px;
    }
  `,
})
export class ToolbarComponent {
  readonly title = input('Nido');
  readonly back = input<string>();
  readonly cart = inject(CartService);
}
