import { CurrencyPipe } from '@angular/common';
import { Component, input } from '@angular/core';

import type { Order } from '../core/orders.service';

@Component({
  selector: 'app-order-items',
  imports: [CurrencyPipe],
  template: `
    <details>
      <summary>Ver artículos</summary>
      <ul>
        @for (item of items(); track item.id) {
          <li>{{ item.qty }} × {{ item.name }} · {{ item.subtotal_usd | currency: 'USD' }}</li>
        }
      </ul>
    </details>
  `,
})
export class OrderItemsComponent {
  readonly items = input.required<Order['items']>();
}
