import type { OnInit } from '@angular/core';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTextarea,
  IonToggle,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { imageOutline } from 'ionicons/icons';

import type { ProductInput } from '../../core/admin.service';
import { AdminService } from '../../core/admin.service';
import { PRODUCT_CATEGORIES } from '../../core/models';
import { ToolbarComponent } from '../../shared/toolbar.component';

addIcons({ imageOutline });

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
    IonIcon,
    IonText,
    FormsModule,
    ToolbarComponent,
  ],
  template: `
    <ion-header
      ><app-toolbar [title]="isNew() ? 'Nuevo producto' : 'Editar producto'" back="/admin/productos"
    /></ion-header>
    <ion-content class="ion-padding">
      <div class="max-w narrow">
        <ion-list>
          <ion-item>
            <ion-input label="Nombre *" labelPlacement="stacked" [(ngModel)]="form.name" required />
          </ion-item>
          <ion-item>
            <ion-select label="Categoría" labelPlacement="stacked" [(ngModel)]="form.category">
              @for (c of categories; track c) {
                <ion-select-option [value]="c">{{ c }}</ion-select-option>
              }
            </ion-select>
          </ion-item>
          <ion-item>
            <ion-input label="Marca" labelPlacement="stacked" [(ngModel)]="form.brand" />
          </ion-item>
          <ion-item>
            <ion-input
              label="Precio USD, con envío *"
              labelPlacement="stacked"
              type="number"
              inputmode="decimal"
              min="0"
              [(ngModel)]="form.price_usd"
            />
          </ion-item>
          <ion-item>
            <ion-textarea
              label="Descripción"
              labelPlacement="stacked"
              [autoGrow]="true"
              rows="3"
              [(ngModel)]="form.description"
            />
          </ion-item>
          <ion-item><ion-toggle [(ngModel)]="form.is_offer">Oferta</ion-toggle></ion-item>
          <ion-item><ion-toggle [(ngModel)]="form.is_recommended">Recomendado</ion-toggle></ion-item>
          <ion-item><ion-toggle [(ngModel)]="form.active">Visible en la tienda</ion-toggle></ion-item>
        </ion-list>

        <h3 class="nido-section-title">Fotos</h3>
        @if (!form.images.length) {
          <p class="nido-empty">Sin fotos. La primera que subas será la portada en la tienda.</p>
        }
        <div class="photos">
          @for (url of form.images; track url; let i = $index) {
            <div class="photo">
              <img [src]="url" [alt]="'Foto ' + (i + 1) + ' de ' + (form.name || 'producto')" loading="lazy" />
              <ion-button
                fill="clear"
                color="tertiary"
                [attr.aria-label]="'Quitar foto ' + (i + 1)"
                (click)="removeImage(url)"
              >
                <ion-icon slot="icon-only" name="trash-outline" />
              </ion-button>
            </div>
          }
        </div>
        <input #file type="file" accept="image/*" multiple hidden (change)="upload(file)" />
        <ion-button fill="outline" [disabled]="uploading()" (click)="file.click()">
          <ion-icon slot="start" name="image-outline" />{{ uploading() ? 'Subiendo…' : 'Agregar fotos' }}
        </ion-button>

        @if (error()) {
          <ion-text color="danger"
            ><p>{{ error() }}</p></ion-text
          >
        }
        <ion-button
          expand="block"
          class="ion-margin-top"
          [disabled]="!form.name.trim() || !(form.price_usd >= 0) || saving() || uploading()"
          (click)="save()"
          >{{ saving() ? 'Guardando…' : 'Guardar' }}</ion-button
        >
      </div>
    </ion-content>
  `,
  styles: `
    .photos {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 8px;
    }
    .photo {
      position: relative;
    }
    .photo img {
      display: block;
      width: 112px;
      height: 112px;
      object-fit: cover;
      border-radius: var(--nido-radius);
      box-shadow: var(--nido-shadow-md);
    }
    .photo ion-button {
      position: absolute;
      top: 4px;
      right: 4px;
      margin: 0;
      --border-radius: 50%;
      --background: rgba(var(--ion-background-color-rgb), 0.92);
    }
  `,
})
export class AdminProductFormPage implements OnInit {
  private readonly admin = inject(AdminService);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  readonly isNew = computed(() => this.id() === 'nuevo');
  readonly categories = PRODUCT_CATEGORIES;
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly error = signal('');
  form: ProductInput = { ...EMPTY };

  async ngOnInit(): Promise<void> {
    if (this.isNew()) return;
    const p = await this.admin.product(this.id());
    if (!p) {
      this.error.set('El producto no existe.');
      return;
    }
    const { id: _id, ...data } = p;
    this.form = data;
  }

  async upload(input: HTMLInputElement): Promise<void> {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length) return;
    this.uploading.set(true);
    this.error.set('');
    try {
      const urls = await Promise.all(files.map((f) => this.admin.uploadImage('products', f)));
      this.form.images = [...this.form.images, ...urls];
    } catch {
      this.error.set('No se pudo subir alguna foto. Intenta de nuevo.');
    } finally {
      this.uploading.set(false);
    }
  }

  // El archivo queda en el bucket: solo se quita del producto.
  removeImage(url: string): void {
    this.form.images = this.form.images.filter((u) => u !== url);
  }

  async save(): Promise<void> {
    this.saving.set(true);
    this.error.set('');
    const f = this.form;
    try {
      await this.admin.saveProduct(this.isNew() ? null : this.id(), {
        ...f,
        name: f.name.trim(),
        brand: f.brand?.trim() || null,
        description: f.description?.trim() || null,
        price_usd: Number(f.price_usd),
      });
      await this.router.navigateByUrl('/admin/productos');
    } catch {
      this.error.set('No se pudo guardar el producto. Intenta de nuevo.');
    } finally {
      this.saving.set(false);
    }
  }
}
