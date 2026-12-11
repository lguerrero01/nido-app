import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon, IonSearchbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { filterOutline } from 'ionicons/icons';

import { AnnouncementsService, type Announcement } from '../../core/announcements.service';
import type { CartItem } from '../../core/cart.service';
import { CatalogCart, catalogCartItem, catalogDiscount } from '../../core/catalog-cart';
import { CatalogService } from '../../core/catalog.service';
import { CommunityService } from '../../core/community.service';
import type { Currency } from '../../core/currency.service';
import { CurrencyService } from '../../core/currency.service';
import type { Banner, BirdForSale, Product, ProductCategory } from '../../core/models';
import { matchesProduct, PRODUCT_CATEGORIES } from '../../core/models';
import { REDUCED_MOTION } from '../../core/reduced-motion';
import { InstallButtonComponent } from '../../shared/install-button.component';
import { PriceComponent } from '../../shared/price.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

import { HighlightRailDirective } from './highlight-rail.directive';

addIcons({ filterOutline });

type StoreCard = {
  item: Omit<CartItem, 'qty'>;
  badge: string;
  description: string | null;
  subtitle: string | null;
  addLabel: string;
  previousPrice?: number;
  discount?: number;
};

type EditorialCard = {
  tag: string;
  title: string;
  link: string[];
  image?: string | null;
  text?: string;
};

const EDITORIAL_CARDS: EditorialCard[] = [
  {
    tag: 'Tip de Manejo',
    title: 'Control de Amoníaco en Cama',
    text: 'Mantén ventilación cruzada los primeros 14 días para evitar problemas respiratorios y ascitis.',
    link: ['/biblioteca', 'temperatura-y-humedad'],
  },
  {
    tag: 'Bioseguridad',
    title: 'Pediluvio en Entrada de Galpón',
    text: 'Renueva el desinfectante cada 48 horas para cortar el ingreso de Coccidiosis y Coriza.',
    link: ['/biblioteca', 'tips-bioseguridad'],
  },
  {
    tag: 'Postura',
    title: 'Calcio Grueso en la Tarde',
    text: 'Suministra carbonato de calcio grueso al final de la tarde para mejorar la cáscara del huevo.',
    link: ['/biblioteca', 'ponedoras'],
  },
];

@Component({
  selector: 'app-store',
  templateUrl: 'store.page.html',
  styleUrls: ['store.page.scss'],
  providers: [CatalogCart],
  imports: [
    DecimalPipe,
    HighlightRailDirective,
    IonHeader,
    IonIcon,
    IonContent,
    IonSearchbar,
    IonButton,
    NgTemplateOutlet,
    RouterLink,
    ToolbarComponent,
    InstallButtonComponent,
    PriceComponent,
    SkeletonComponent,
  ],
})
export class StorePage {
  private readonly catalog = inject(CatalogService);
  private readonly announcements = inject(AnnouncementsService);
  private readonly community = inject(CommunityService);
  readonly catalogCart = inject(CatalogCart);
  readonly featuredNews = resource({ loader: () => this.announcements.featured() });
  private readonly dismissedNews = signal('');
  readonly featured = computed(() => {
    const article = this.featuredNews.hasValue() ? this.featuredNews.value() : null;
    return article?.id === this.dismissedNews() ? null : article;
  });

  readonly categories = PRODUCT_CATEGORIES;
  readonly editorialArticles = resource({
    loader: async (): Promise<EditorialCard[]> => {
      const section = (await this.catalog.sections()).find(({ slug }) => slug === 'tips-bioseguridad');
      if (!section) return [];

      const articles = [...(await this.catalog.articlePreviews(section.id))];
      for (let index = articles.length - 1; index > 0; index--) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [articles[index], articles[randomIndex]] = [articles[randomIndex], articles[index]];
      }

      return articles.slice(0, 3).map(({ title, slug, cover_image, excerpt }) => ({
        tag: 'Bioseguridad',
        title,
        link: ['/articulo', slug],
        image: cover_image,
        text: excerpt && [...excerpt].length === 180 ? excerpt + '…' : (excerpt ?? undefined),
      }));
    },
  });
  readonly editorialCards = computed(() => {
    const cards = this.editorialArticles.hasValue() ? this.editorialArticles.value() : [];
    return cards.length ? cards : EDITORIAL_CARDS;
  });
  private readonly bannerLabels: Partial<Record<ProductCategory, string>> = {
    aves: 'Ver aves disponibles',
    vacunas: 'Explorar vacunas',
    alimentos: 'Ver alimentos',
  };
  readonly products = signal<Product[]>([]);
  readonly birds = signal<BirdForSale[]>([]);
  readonly banners = signal<Banner[]>([]);
  readonly ratings = resource({
    params: () => ({ products: this.products(), birds: this.birds() }),
    loader: async ({ params }) => {
      const [products, birds] = await Promise.all([
        this.community.reviewStats(
          params.products.map(({ id }) => id),
          'product',
        ),
        this.community.reviewStats(
          params.birds.map(({ id }) => id),
          'bird',
        ),
      ]);
      return {
        product: new Map(products.map((row) => [row.product_id, row])),
        bird: new Map(birds.map((row) => [row.bird_id, row])),
      };
    },
  });
  readonly exchange = inject(CurrencyService);
  readonly filtersOpen = signal(false);
  private readonly loaded = signal(false);
  readonly slide = signal(0);
  readonly rotating = signal(true);
  readonly hovering = signal(false);
  readonly reducedMotion = inject(REDUCED_MOTION);
  readonly visible = signal(false);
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
  readonly loading = computed(() => !this.loaded() && !this.error());

  /** Sin búsqueda ni filtro: se muestran banners, ofertas y recomendaciones. */
  readonly browsing = computed(() => !this.search() && !this.category());
  private readonly catalogCards = computed(() =>
    this.products().map((product) => ({
      product,
      card: {
        item: catalogCartItem(product),
        ...(product.is_offer ? catalogDiscount(product) : undefined),
        badge: product.category,
        description: product.description,
        subtitle: /[\p{L}\p{N}]/u.test(product.brand ?? '') ? product.brand?.trim() || null : null,
        addLabel: `Agregar ${product.name} al carrito`,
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
          item: catalogCartItem(bird),
          badge: 'Aves',
          description: bird.description,
          subtitle: `${bird.age_weeks} semanas${vaccines}`,
          addLabel: `Agregar ${bird.breed} al carrito`,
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

  ionViewWillEnter(): void {
    this.featuredNews.reload();
    if (this.loaded())
      void this.catalog
        .birds()
        .then((birds) => this.birds.set(birds))
        .catch(() => undefined);
  }

  dismissNews(article: Announcement): void {
    this.announcements.dismiss(article.id);
    this.dismissedNews.set(article.id);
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
    this.filtersOpen.set(true);
    heading.focus({ preventScroll: true });
    requestAnimationFrame(() => heading.scrollIntoView({ block: 'start' }));
  }

  detailLink(item: Omit<CartItem, 'qty'>): string[] {
    return ['/tienda', item.kind === 'bird' ? 'ave' : 'producto', item.id];
  }
}
