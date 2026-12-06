import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from './auth.service';
import type { CartItem } from './cart.service';
import { CartService } from './cart.service';
import { loginUrl } from './guards';
import type { BirdForSale, Product } from './models';
import { ToastService } from './toast.service';

export function catalogCartItem(entry: Product | BirdForSale): Omit<CartItem, 'qty'> {
  const bird = 'breed' in entry;
  return {
    kind: bird ? 'bird' : 'product',
    id: entry.id,
    name: bird ? entry.breed : entry.name,
    price_usd: entry.price_usd,
    image: entry.images[0],
  };
}

export function catalogDiscount(product: Product): { previousPrice: number; discount: number } | undefined {
  const previousPrice = product.compare_at_usd;
  if (previousPrice == null || previousPrice <= product.price_usd) return undefined;
  return { previousPrice, discount: Math.round((1 - product.price_usd / previousPrice) * 100) };
}

@Injectable()
export class CatalogCart {
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  readonly feedback = signal(0);

  async add(item: Omit<CartItem, 'qty'>): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      await this.router.navigateByUrl(loginUrl(this.router, this.router.url));
      return;
    }
    this.cart.add(item);
    this.feedback.update((count) => count + 1);
    await this.toast.show(`${item.name} agregado al carrito`);
  }
}
