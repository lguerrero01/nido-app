import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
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
  previousPrice?: number;
  discount?: number;
};

const EDITORIAL_CARDS = [
  {
    tag: 'Tip de Manejo',
    title: 'Control de Amoníaco en Cama',
    text: 'Mantén ventilación cruzada los primeros 14 días para evitar problemas respiratorios y ascitis.',
    section: 'temperatura-y-humedad',
  },
  {
    tag: 'Bioseguridad',
    title: 'Pediluvio en Entrada de Galpón',
    text: 'Renueva el desinfectante cada 48 horas para cortar el ingreso de Coccidiosis y Coriza.',
    section: 'tips-bioseguridad',
  },
  {
    tag: 'Postura',
    title: 'Calcio Grueso en la Tarde',
    text: 'Suministra carbonato de calcio grueso al final de la tarde para mejorar la cáscara del huevo.',
    section: 'ponedoras',
  },
];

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
    RouterLink,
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
  readonly editorialCards = EDITORIAL_CARDS;
  private readonly bannerLabels: Partial<Record<ProductCategory, string>> = {
    aves: 'Ver aves disponibles',
    vacunas: 'Explorar vacunas',
    alimentos: 'Ver alimentos',
  };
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
        items: cards
          .filter(({ product }) => product.is_offer)
          .map(({ product, card }): StoreCard => {
            const previousPrice = product.compare_at_usd;
            if (previousPrice == null || previousPrice <= product.price_usd) return card;
            return {
              ...card,
              previousPrice,
              discount: Math.round((1 - product.price_usd / previousPrice) * 100),
            };
          }),
      },
      {
        title: 'Recomendaciones Nido',
        kind: 'rec-card',
        items: cards
          .filter(({ product }) => product.is_recommended)
          .map(({ card }): StoreCard => ({ ...card, badge: card.subtitle || card.badge })),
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

  bannerLabel(banner: Banner, category: ProductCategory): string {
    return banner.button_text?.trim() || this.bannerLabels[category] || `Ver ${category}`;
  }

  selectBannerCategory(category: ProductCategory, heading: HTMLElement): void {
    this.hovering.set(false);
    this.search.set('');
    this.category.set(category);
    heading.focus({ preventScroll: true });
    requestAnimationFrame(() => heading.scrollIntoView({ block: 'start' }));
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
