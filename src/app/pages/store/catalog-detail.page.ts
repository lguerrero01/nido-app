import { Component, inject, resource, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon } from '@ionic/angular';

import { CatalogCart, catalogCartItem, catalogDiscount } from '../../core/catalog-cart';
import { CatalogService } from '../../core/catalog.service';
import type { BirdForSale, Product } from '../../core/models';
import { REDUCED_MOTION } from '../../core/reduced-motion';
import { BirdQuantityComponent } from '../../shared/bird-quantity.component';
import { PriceComponent } from '../../shared/price.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

import { CatalogReviewsComponent } from './catalog-reviews.component';

@Component({
  selector: 'app-catalog-detail',
  imports: [
    BirdQuantityComponent,
    CatalogReviewsComponent,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    PriceComponent,
    SkeletonComponent,
    ToolbarComponent,
  ],
  providers: [CatalogCart],
  templateUrl: 'catalog-detail.page.html',
  styleUrl: 'catalog-detail.page.scss',
})
export class CatalogDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly catalog = inject(CatalogService);
  private readonly params = toSignal(this.route.paramMap);
  private readonly reducedMotion = inject(REDUCED_MOTION);

  protected readonly bird = this.route.snapshot.data['bird'] === true;
  protected readonly title = this.bird ? 'Detalle del ave' : 'Detalle del producto';
  protected readonly catalogCart = inject(CatalogCart);
  protected readonly cartItem = catalogCartItem;
  protected readonly discountFor = catalogDiscount;
  protected readonly quantity = signal(1);
  protected readonly photoIndex = signal(0);
  protected readonly detail = resource<Product | BirdForSale | null, string | undefined>({
    params: () => this.params()?.get('id') ?? undefined,
    loader: ({ params: id }) => {
      this.photoIndex.set(0);
      this.quantity.set(1);
      return this.bird ? this.catalog.bird(id) : this.catalog.product(id);
    },
  });

  ionViewWillEnter(): void {
    if (this.bird && this.detail.hasValue()) this.detail.reload();
  }

  protected updatePhoto(gallery: HTMLElement): void {
    if (gallery.clientWidth) this.photoIndex.set(Math.round(gallery.scrollLeft / gallery.clientWidth));
  }

  protected showPhoto(gallery: HTMLElement, index: number): void {
    gallery.scrollTo({ left: index * gallery.clientWidth, behavior: this.reducedMotion() ? 'instant' : 'smooth' });
  }
}
