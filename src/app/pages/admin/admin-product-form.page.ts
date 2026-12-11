import type { OnInit } from '@angular/core';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTextarea,
  IonToggle,
} from '@ionic/angular';

import type { ProductInput } from '../../core/admin.service';
import { AdminService } from '../../core/admin.service';
import { PRODUCT_CATEGORIES } from '../../core/models';
import { textError, numberError, MAX_PRICE } from '../../core/validation';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

import { ImageListComponent } from './image-list.component';

const EMPTY: ProductInput = {
  category: 'alimentos',
  name: '',
  brand: null,
  price_usd: 0,
  description: null,
  images: [],
  is_offer: false,
  is_recommended: false,
  active: true,
};

/** Alta y edición de un producto. Ruta: /admin/productos/nuevo o /admin/productos/:id */
@Component({
  selector: 'app-admin-product-form',
  imports: [
    SkeletonComponent,
    IonHeader,
    IonContent,
    IonList,
    IonItem,
    IonInput,
    IonTextarea,
    IonSelect,
    IonSelectOption,
    IonToggle,
    IonButton,
    IonText,
    FormsModule,
    ImageListComponent,
    ToolbarComponent,
  ],
  template: `
    <ion-header
      ><app-toolbar [title]="isNew() ? 'Nuevo producto' : 'Editar producto'" back="/admin/productos"
    /></ion-header>
    <ion-content class="ion-padding">
      <div class="max-w narrow">
        @if (loading()) {
          <app-skeleton variant="form" [count]="8" style="--nido-skeleton-height: 60px" />
        } @else if (ready()) {
          <ion-list animate.enter="nido-enter">
            <ion-item>
              <ion-input
                label="Nombre *"
                labelPlacement="stacked"
                [(ngModel)]="form.name"
                required
                #nameModel="ngModel"
                maxlength="120"
                [errorText]="textError(form.name, 120, 1) ?? ''"
                [class.ion-invalid]="!!textError(form.name, 120, 1)"
                [class.ion-touched]="nameModel.touched"
              />
            </ion-item>
            <ion-item>
              <ion-select
                cancelText="Cancelar"
                okText="Aceptar"
                label="Categoría"
                labelPlacement="stacked"
                [(ngModel)]="form.category"
              >
                @for (c of categories; track c) {
                  <ion-select-option [value]="c">{{ c }}</ion-select-option>
                }
              </ion-select>
            </ion-item>
            <ion-item>
              <ion-input
                label="Marca"
                labelPlacement="stacked"
                [(ngModel)]="form.brand"
                #brandModel="ngModel"
                maxlength="120"
                [errorText]="textError(form.brand, 120) ?? ''"
                [class.ion-invalid]="!!textError(form.brand, 120)"
                [class.ion-touched]="brandModel.touched"
              />
            </ion-item>
            <ion-item>
              <ion-input
                label="Precio USD, con envío *"
                labelPlacement="stacked"
                type="number"
                inputmode="decimal"
                min="0.01"
                [(ngModel)]="form.price_usd"
                #priceModel="ngModel"
                [max]="maxPrice"
                step="0.01"
                required
                [errorText]="numberError(form.price_usd, 0.01, maxPrice, 2) ?? ''"
                [class.ion-invalid]="!!numberError(form.price_usd, 0.01, maxPrice, 2)"
                [class.ion-touched]="priceModel.touched"
              />
            </ion-item>
            <ion-item>
              <ion-input
                label="Precio anterior en USD (opcional)"
                labelPlacement="stacked"
                type="number"
                inputmode="decimal"
                step="0.01"
                [(ngModel)]="form.compare_at_usd"
                #previousModel="ngModel"
                min="0.01"
                [max]="maxPrice"
                [errorText]="previousPriceError() ?? ''"
                [class.ion-invalid]="!!previousPriceError()"
                [class.ion-touched]="previousModel.touched"
              />
            </ion-item>
            <ion-item>
              <ion-textarea
                label="Descripción"
                labelPlacement="stacked"
                [autoGrow]="true"
                rows="3"
                [(ngModel)]="form.description"
                #descriptionModel="ngModel"
                maxlength="2000"
                [errorText]="textError(form.description, 2000) ?? ''"
                [class.ion-invalid]="!!textError(form.description, 2000)"
                [class.ion-touched]="descriptionModel.touched"
              />
            </ion-item>
            <ion-item><ion-toggle [(ngModel)]="form.is_offer">Oferta</ion-toggle></ion-item>
            <ion-item><ion-toggle [(ngModel)]="form.is_recommended">Recomendado</ion-toggle></ion-item>
            <ion-item><ion-toggle [(ngModel)]="form.active">Visible en la tienda</ion-toggle></ion-item>
          </ion-list>

          <app-image-list
            folder="products"
            [subject]="form.name || 'producto'"
            emptyMessage="Sin fotos. La primera que subas será la portada en la tienda."
            [(images)]="form.images"
            (uploadingChange)="uploading.set($event)"
          />

          <ion-button
            expand="block"
            class="ion-margin-top"
            [disabled]="!valid() || saving() || uploading()"
            (click)="save()"
            >{{ saving() ? 'Guardando…' : 'Guardar' }}</ion-button
          >
        }
        @if (error()) {
          <ion-text color="danger"
            ><p role="alert">{{ error() }}</p></ion-text
          >
        }
      </div>
    </ion-content>
  `,
})
export class AdminProductFormPage implements OnInit {
  protected readonly textError = textError;
  protected readonly numberError = numberError;

  private readonly admin = inject(AdminService);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  readonly isNew = computed(() => this.id() === 'nuevo');
  readonly categories = PRODUCT_CATEGORIES;
  readonly loading = signal(false);
  private readonly productLoaded = signal(false);
  readonly ready = computed(() => this.isNew() || this.productLoaded());
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly error = signal('');
  form: ProductInput = { ...EMPTY };
  private originalComparePrice?: number | null;

  async ngOnInit(): Promise<void> {
    if (this.isNew()) return;
    this.loading.set(true);
    try {
      const p = await this.admin.product(this.id());
      if (!p) {
        this.error.set('El producto no existe.');
        return;
      }
      this.originalComparePrice = p.compare_at_usd;
      this.form = p;
      this.productLoaded.set(true);
    } catch {
      this.error.set('No se pudo cargar el producto.');
    } finally {
      this.loading.set(false);
    }
  }

  readonly maxPrice = MAX_PRICE;

  previousPriceError(): string | null {
    const previous = this.form.compare_at_usd;
    if (previous == null) return null;
    return (
      numberError(previous, 0.01, MAX_PRICE, 2) ??
      (Number(previous) <= Number(this.form.price_usd) ? 'El precio anterior debe ser mayor que el actual.' : null)
    );
  }

  valid(): boolean {
    const { name, brand, description, price_usd } = this.form;
    return (
      !textError(name, 120, 1) &&
      !textError(brand, 120) &&
      !textError(description, 2000) &&
      !numberError(price_usd, 0.01, MAX_PRICE, 2) &&
      !this.previousPriceError()
    );
  }

  async save(): Promise<void> {
    if (!this.valid() || this.saving() || this.uploading()) return;
    this.error.set('');
    const f = this.form;
    const price = Number(f.price_usd);
    const previous = f.compare_at_usd == null ? null : Number(f.compare_at_usd);
    this.saving.set(true);
    try {
      await this.admin.saveProduct(this.isNew() ? null : this.id(), {
        category: f.category,
        images: f.images,
        active: f.active,
        is_offer: f.is_offer,
        is_recommended: f.is_recommended,
        name: f.name.trim(),
        brand: f.brand?.trim() || null,
        description: f.description?.trim() || null,
        price_usd: price,
        ...(previous !== null || this.originalComparePrice != null ? { compare_at_usd: previous } : {}),
      });
      await this.router.navigateByUrl('/admin/productos');
    } catch {
      this.error.set('No se pudo guardar el producto. Intenta de nuevo.');
    } finally {
      this.saving.set(false);
    }
  }
}
