import { computed, Injectable, signal } from '@angular/core';

export interface CartItem {
  kind: 'product' | 'bird';
  id: string;
  name: string;
  price_usd: number;
  qty: number;
  image?: string;
  stock?: number;
}

const KEY = 'nido.cart';

/** Carrito local (localStorage). Se convierte en orden al pagar. */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly added = signal(0);
  readonly addFeedback = this.added.asReadonly();
  readonly items = signal<CartItem[]>(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
  readonly count = computed(() => this.items().reduce((n, i) => n + i.qty, 0));
  readonly total = computed(() => this.items().reduce((n, i) => n + i.qty * i.price_usd, 0));

  add(item: Omit<CartItem, 'qty'>, quantity = 1): boolean {
    const items = this.items();
    const found = items.find((i) => i.kind === item.kind && i.id === item.id);
    const qty = (found?.qty ?? 0) + quantity;
    if (item.kind === 'bird' && (!Number.isInteger(quantity) || quantity < 1 || qty > (item.stock ?? 0))) {
      return false;
    }
    this.save(
      found ? items.map((i) => (i === found ? { ...i, stock: item.stock, qty } : i)) : [...items, { ...item, qty }],
    );
    this.added.update((count) => count + 1);
    return true;
  }

  setBirdQuantity(item: CartItem, qty: number): void {
    if (item.kind !== 'bird' || !Number.isInteger(qty) || qty < 1 || qty > (item.stock ?? 0)) return;
    this.save(this.items().map((i) => (i === item ? { ...i, qty } : i)));
  }

  updateBirdStocks(ids: string[], stocks: ReadonlyMap<string, number>): void {
    const requested = new Set(ids);
    this.save(
      this.items().map((item) =>
        item.kind === 'bird' && requested.has(item.id) ? { ...item, stock: stocks.get(item.id) ?? 0 } : item,
      ),
    );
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
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      // Los cambios siguen disponibles en esta sesión.
    }
  }
}
