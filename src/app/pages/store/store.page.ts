import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon, IonSearchbar } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import type { CartItem } from '../../core/cart.service';
import { CartService } from '../../core/cart.service';
import { CatalogService } from '../../core/catalog.service';
import type { Currency } from '../../core/currency.service';
import { CurrencyService } from '../../core/currency.service';
import { loginUrl } from '../../core/guards';
import type { Banner, BirdForSale, Product, ProductCategory } from '../../core/models';
import { matchesProduct, PRODUCT_CATEGORIES } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { PriceComponent } from '../../shared/price.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

type StoreCard = {
  item: Omit<CartItem, 'qty'>;
  badge: string;
  description: string | null;
  subtitle: string | null;
  addLabel: string;
};

@Component({
  selector: 'app-store',
  templateUrl: 'store.page.html',
  styleUrls: ['store.page.scss'],
  imports: [
    IonHeader,
    IonIcon,
    IonContent,
    IonSearchbar,
    IonButton,
    NgTemplateOutlet,
    ToolbarComponent,
    PriceComponent,
  ],
})
export class StorePage {
  private readonly catalog = inject(CatalogService);
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly categories = PRODUCT_CATEGORIES;
  readonly products = signal<Product[]>([]);
  readonly birds = signal<BirdForSale[]>([]);
  readonly banners = signal<Banner[]>([]);
  readonly exchange = inject(CurrencyService);
  readonly loaded = signal(false);
  readonly slide = signal(0);
  readonly rotating = signal(true);
  readonly hovering = signal(false);
  readonly reducedMotion;
  private readonly visible = signal(false);
  readonly categoryIcons: Record<ProductCategory, string> = {
    aves: '🐣',
    alimentos: '🌾',
    complementos: '🧪',
    vacunas: '💉',
    medicina: '💊',
    limpieza: '🧽',
    equipos: '🪣',
    otros: '📦',
  };
  readonly currencies: readonly { value: Currency; label: string }[] = [
    { value: 'USD', label: 'USD' },
    { value: 'BS', label: 'Bs.' },
  ];
  readonly search = signal('');
  readonly category = signal<ProductCategory | null>(null);
  readonly error = signal(false);

  /** Sin búsqueda ni filtro: se muestran banners, ofertas y recomendaciones. */
  readonly browsing = computed(() => !this.search() && !this.category());
  private readonly catalogCards = computed(() =>
    this.products().map((product) => ({
      product,
      card: {
        item: {
          kind: 'product',
          id: product.id,
          name: product.name,
          price_usd: product.price_usd,
          image: product.images[0],
        },
        badge: product.category,
        description: product.description,
        subtitle: product.brand,
        addLabel: `Agregar al carrito: ${product.name}`,
      } satisfies StoreCard,
    })),
  );
  readonly highlights = computed(() => {
    const cards = this.catalogCards();
    return [
      {
        title: 'Ofertas del Día',
        kind: 'offer-card',
        items: cards.filter(({ product }) => product.is_offer).map(({ card }) => card),
      },
      {
        title: 'Recomendaciones Nido',
        kind: 'rec-card',
        items: cards
          .filter(({ product }) => product.is_recommended)
          .map(({ card }) => ({ ...card, badge: card.subtitle || card.badge })),
      },
    ];
  });

  readonly filteredProducts = computed(() => {
    const q = this.search().toLowerCase();
    const cat = this.category();
    if (cat === 'aves') return [];
    return this.catalogCards()
      .filter(({ product }) => (!cat || product.category === cat) && (!q || matchesProduct(product, q)))
      .map(({ card }) => card);
  });

  readonly filteredBirds = computed(() => {
    const q = this.search().toLowerCase();
    const cat = this.category();
    if (cat && cat !== 'aves') return [];
    return this.birds()
      .filter((bird) => !q || bird.breed.toLowerCase().includes(q))
      .map((bird): StoreCard => {
        const vaccines = bird.vaccines.length ? ` · Vacunas: ${bird.vaccines.join(', ')}` : '';
        return {
          item: {
            kind: 'bird',
            id: bird.id,
            name: bird.breed,
            price_usd: bird.price_usd,
            image: bird.images[0],
          },
          badge: 'Aves',
          description: bird.description,
          subtitle: `${bird.age_weeks} semanas${vaccines}`,
          addLabel: `Agregar al carrito: ${bird.breed}`,
        };
      });
  });

  constructor() {
    Promise.all([this.catalog.products(), this.catalog.birds(), this.catalog.banners()])
      .then(([products, birds, banners]) => {
        this.products.set(products);
        this.birds.set(birds);
        this.banners.set(banners);
        this.loaded.set(true);
      })
      .catch(() => this.error.set(true));

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = signal(motion.matches);
    const updateMotion = () => this.reducedMotion.set(motion.matches);
    motion.addEventListener('change', updateMotion);
    inject(DestroyRef).onDestroy(() => motion.removeEventListener('change', updateMotion));

    effect((onCleanup) => {
      const count = this.banners().length;
      if (
        count < 2 ||
        !this.visible() ||
        !this.browsing() ||
        !this.rotating() ||
        this.reducedMotion() ||
        this.hovering()
      )
        return;
      const timer = window.setInterval(() => this.slide.update((index) => (index + 1) % count), 5000);
      onCleanup(() => window.clearInterval(timer));
    });
  }

  ionViewDidEnter(): void {
    this.visible.set(true);
  }

  ionViewWillLeave(): void {
    this.visible.set(false);
    this.hovering.set(false);
  }

  stopRotation(): void {
    this.rotating.set(false);
  }

  selectSlide(index: number): void {
    this.stopRotation();
    this.slide.set(index);
  }

  toggleCategory(c: ProductCategory): void {
    this.category.update((cur) => (cur === c ? null : c));
  }

  /** Ver la tienda es libre; comprar requiere registro. */
  async add(item: Omit<CartItem, 'qty'>): Promise<void> {
    if (!this.auth.isLoggedIn()) {
      this.router.navigateByUrl(loginUrl(this.router, this.router.url));
      return;
    }
    this.cart.add(item);
    await this.toast.show(`${item.name} agregado al carrito`);
  }
}
