import { computed, Injectable, signal } from '@angular/core';

export interface CartItem {
  kind: 'product' | 'bird';
  id: string;
  name: string;
  price_usd: number;
  qty: number;
  image?: string;
}

const KEY = 'nido.cart';

/** Carrito local (localStorage). Se convierte en orden al pagar. */
@Injectable({ providedIn: 'root' })
export class CartService {
  readonly items = signal<CartItem[]>(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
  readonly count = computed(() => this.items().reduce((n, i) => n + i.qty, 0));
  readonly total = computed(() => this.items().reduce((n, i) => n + i.qty * i.price_usd, 0));

  add(item: Omit<CartItem, 'qty'>): void {
    const items = this.items();
    const found = items.find((i) => i.kind === item.kind && i.id === item.id);
    this.save(found ? items.map((i) => (i === found ? { ...i, qty: i.qty + 1 } : i)) : [...items, { ...item, qty: 1 }]);
  }

  remove(item: CartItem): void {
    this.save(this.items().filter((i) => i !== item));
  }

  clear(): void {
    this.items.set([]);
    try {
      localStorage.removeItem(KEY);
    } catch {
      // El pedido ya quedó registrado. El carrito se vacía en esta sesión.
    }
  }

  private save(items: CartItem[]) {
    this.items.set(items);
    localStorage.setItem(KEY, JSON.stringify(items));
  }
}
