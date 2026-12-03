import { CurrencyPipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonChip,
  IonContent,
  IonHeader,
  IonSearchbar,
  IonText,
  ToastController,
} from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import type { CartItem } from '../../core/cart.service';
import { CartService } from '../../core/cart.service';
import { CatalogService } from '../../core/catalog.service';
import { loginUrl } from '../../core/guards';
import type { Banner, BirdForSale, Product, ProductCategory } from '../../core/models';
import { PRODUCT_CATEGORIES } from '../../core/models';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-store',
  templateUrl: 'store.page.html',
  styleUrls: ['store.page.scss'],
  imports: [
    IonHeader,
    IonContent,
    IonSearchbar,
    IonChip,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonButton,
    IonText,
    CurrencyPipe,
    DecimalPipe,
    NgTemplateOutlet,
    ToolbarComponent,
  ],
})
export class StorePage {
  private readonly catalog = inject(CatalogService);
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastController);

  readonly categories = PRODUCT_CATEGORIES;
  readonly products = signal<Product[]>([]);
  readonly birds = signal<BirdForSale[]>([]);
  readonly banners = signal<Banner[]>([]);
  readonly rate = signal<number | null>(null);
  readonly search = signal('');
  readonly category = signal<ProductCategory | null>(null);
  readonly error = signal(false);

  /** Sin búsqueda ni filtro: se muestran banners, ofertas y recomendaciones. */
  readonly browsing = computed(() => !this.search() && !this.category());
  readonly highlights = computed(() => [
    { title: 'Ofertas', items: this.products().filter((p) => p.is_offer) },
    { title: 'Recomendaciones', items: this.products().filter((p) => p.is_recommended) },
  ]);

  readonly filteredProducts = computed(() => {
    const q = this.search().toLowerCase();
    const cat = this.category();
    if (cat === 'aves') return [];
    return this.products().filter(
      (p) => (!cat || p.category === cat) && (!q || `${p.name} ${p.brand ?? ''}`.toLowerCase().includes(q)),
    );
  });

  readonly filteredBirds = computed(() => {
    const q = this.search().toLowerCase();
    const cat = this.category();
    if (cat && cat !== 'aves') return [];
    return this.birds().filter((b) => !q || b.breed.toLowerCase().includes(q));
  });

  constructor() {
    Promise.all([this.catalog.products(), this.catalog.birds(), this.catalog.banners(), this.catalog.todayRate()])
      .then(([products, birds, banners, rate]) => {
        this.products.set(products);
        this.birds.set(birds);
        this.banners.set(banners);
        this.rate.set(rate);
      })
      .catch(() => this.error.set(true));
  }

  toggleCategory(c: ProductCategory): void {
    this.category.update((cur) => (cur === c ? null : c));
  }

  readonly productItem = (p: Product): Omit<CartItem, 'qty'> => ({
    kind: 'product',
    id: p.id,
    name: p.name,
    price_usd: p.price_usd,
    image: p.images[0],
  });
  readonly birdItem = (b: BirdForSale): Omit<CartItem, 'qty'> => ({
    kind: 'bird',
    id: b.id,
    name: b.breed,
    price_usd: b.price_usd,
    image: b.images[0],
  });

  /** Ver la tienda es libre; comprar requiere registro. */
  async add(item: Omit<CartItem, 'qty'>): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      this.router.navigateByUrl(loginUrl(this.router.url));
      return;
    }
    this.cart.add(item);
    const t = await this.toast.create({
      message: `${item.name} agregado al carrito`,
      duration: 1500,
      color: 'tertiary',
    });
    t.present();
  }
}
