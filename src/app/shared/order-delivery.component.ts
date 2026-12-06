import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

import type { Order } from '../core/orders.service';

@Component({
  selector: 'app-order-delivery',
  imports: [DatePipe],
  template: `
    @if (order().shipping_address; as address) {
      <p class="nido-delivery-address">Dirección de entrega: {{ address }}</p>
    }
    @if (mapUrl(); as url) {
      <p><a [href]="url" target="_blank" rel="noopener">Ver en el mapa</a></p>
    }
    @if (order().received_at; as receivedAt) {
      <p>
        Recibido el <time [attr.datetime]="receivedAt">{{ receivedAt | date: 'medium' }}</time>
      </p>
    }
  `,
  styles: `
    .nido-delivery-address {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
  `,
})
export class OrderDeliveryComponent {
  readonly order = input.required<Order>();
  protected readonly mapUrl = computed(() => {
    const { shipping_lat: lat, shipping_lng: lng } = this.order();
    return lat == null || lng == null ? null : `https://www.google.com/maps?q=${lat},${lng}`;
  });
}
