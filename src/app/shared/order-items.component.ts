import { CurrencyPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import type { Order } from '../core/orders.service';

@Component({
  selector: 'app-order-items',
  imports: [CurrencyPipe, RouterLink],
  template: `
    <details>
      <summary>Ver artículos</summary>
      <ul>
        @for (item of items(); track item.id) {
          <li>
            {{ item.qty }} × {{ item.name }} · {{ item.subtotal_usd | currency: 'USD' }}
            @if (canReview() && (item.product_id || item.bird_id)) {
              <a
                [routerLink]="['/tienda', item.bird_id ? 'ave' : 'producto', item.bird_id ?? item.product_id]"
                fragment="nido-reviews-title"
                [attr.aria-label]="'Califica tu compra: ' + item.name"
                >Califica tu compra</a
              >
            }
          </li>
        }
      </ul>
    </details>
  `,
})
export class OrderItemsComponent {
  readonly items = input.required<Order['items']>();
  readonly canReview = input(false);
}
