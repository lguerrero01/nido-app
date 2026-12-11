import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AlertController,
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
  IonToggle,
} from '@ionic/angular';
import type { ViewWillEnter } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { arrowDownOutline, arrowUpOutline, trashOutline } from 'ionicons/icons';

import { AdminService } from '../../core/admin.service';
import type { AdminBanner, BannerInput, ProductCategory } from '../../core/models';
import { PRODUCT_CATEGORIES } from '../../core/models';
import { textError, urlError } from '../../core/validation';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

import { ImageListComponent } from './image-list.component';

addIcons({ arrowDownOutline, arrowUpOutline, trashOutline });

type BannerRow = AdminBanner & {
  draftLink: string;
  draftCategory: ProductCategory | null;
  draftButtonText: string;
};

function bannerRow(banner: AdminBanner): BannerRow {
  return {
    ...banner,
    draftLink: banner.link ?? '',
    draftCategory: banner.category ?? null,
    draftButtonText: banner.button_text ?? '',
  };
}

@Component({
  selector: 'app-admin-banners',
  imports: [
    IonHeader,
    IonContent,
    IonList,
    IonItem,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonToggle,
    IonButton,
    IonIcon,
    IonText,
    FormsModule,
    SkeletonComponent,
    ToolbarComponent,
    ImageListComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Banners" back="/admin" /></ion-header>
    <ion-content class="ion-padding">
      <div class="max-w narrow">
        @if (banners(); as list) {
          <app-image-list
            folder="banners"
            label="Nuevo banner"
            [disabled]="busy()"
            [multiple]="false"
            [(images)]="newImage"
            (uploadingChange)="uploading.set($event)"
          />
          <ion-button [disabled]="!newImage.length || busy() || uploading()" (click)="create()"
            >Crear banner</ion-button
          >

          <ion-list class="ion-margin-top">
            @for (banner of list; track banner.id; let index = $index) {
              <ion-item animate.enter="nido-enter">
                <div class="banner">
                  <div class="banner-controls">
                    <img [src]="banner.image_url" [alt]="'Banner ' + (index + 1)" loading="lazy" decoding="async" />
                    <ion-toggle
                      [checked]="banner.active"
                      [disabled]="busy()"
                      [attr.aria-label]="'Visible, banner ' + (index + 1)"
                      (ionChange)="setVisibility(banner, $event.detail.checked)"
                      >Visible</ion-toggle
                    >
                  </div>
                  <ion-input
                    label="Enlace"
                    labelPlacement="stacked"
                    [(ngModel)]="banner.draftLink"
                    [disabled]="busy()"
                    #linkModel="ngModel"
                    type="url"
                    inputmode="url"
                    autocomplete="url"
                    maxlength="2048"
                    [errorText]="urlError(banner.draftLink) ?? ''"
                    [class.ion-invalid]="!!urlError(banner.draftLink)"
                    [class.ion-touched]="linkModel.touched"
                  />
                  <ion-select
                    cancelText="Cancelar"
                    okText="Aceptar"
                    label="Categoría del botón"
                    labelPlacement="stacked"
                    [(ngModel)]="banner.draftCategory"
                    [disabled]="busy()"
                  >
                    <ion-select-option [value]="null">Sin botón de categoría</ion-select-option>
                    @for (category of categories; track category) {
                      <ion-select-option [value]="category">{{ category }}</ion-select-option>
                    }
                  </ion-select>
                  @if (banner.draftCategory) {
                    <ion-input
                      label="Texto del botón (opcional)"
                      labelPlacement="stacked"
                      [(ngModel)]="banner.draftButtonText"
                      [disabled]="busy()"
                      #buttonModel="ngModel"
                      maxlength="120"
                      [errorText]="textError(banner.draftButtonText, 120) ?? ''"
                      [class.ion-invalid]="!!textError(banner.draftButtonText, 120)"
                      [class.ion-touched]="buttonModel.touched"
                    />
                  }
                  <div class="banner-controls">
                    <ion-button
                      fill="outline"
                      [disabled]="
                        busy() || urlError(banner.draftLink) || (banner.draftLink.trim() || null) === banner.link
                      "
                      (click)="update(banner, { link: banner.draftLink.trim() || null })"
                    >
                      Guardar enlace
                    </ion-button>
                    <ion-button
                      fill="outline"
                      [disabled]="
                        busy() ||
                        !categoryChanged(banner) ||
                        (banner.draftCategory && textError(banner.draftButtonText, 120))
                      "
                      (click)="saveCategory(banner)"
                    >
                      Guardar botón
                    </ion-button>
                    <ion-button
                      fill="clear"
                      [attr.aria-label]="'Subir banner ' + (index + 1)"
                      [disabled]="busy() || index === 0"
                      (click)="move(list, index, -1)"
                    >
                      <ion-icon slot="icon-only" name="arrow-up-outline" aria-hidden="true" />
                    </ion-button>
                    <ion-button
                      fill="clear"
                      [attr.aria-label]="'Bajar banner ' + (index + 1)"
                      [disabled]="busy() || index === list.length - 1"
                      (click)="move(list, index, 1)"
                    >
                      <ion-icon slot="icon-only" name="arrow-down-outline" aria-hidden="true" />
                    </ion-button>
                    <ion-button
                      fill="clear"
                      color="tertiary"
                      [attr.aria-label]="'Eliminar banner ' + (index + 1)"
                      [disabled]="busy()"
                      (click)="remove(banner)"
                    >
                      <ion-icon slot="icon-only" name="trash-outline" aria-hidden="true" />
                    </ion-button>
                  </div>
                </div>
              </ion-item>
            } @empty {
              <p class="nido-empty">Todavía no hay banners. Agrega una imagen para crear el primero.</p>
            }
          </ion-list>
        } @else if (!error()) {
          <app-skeleton variant="form" label="Cargando editor de banners" style="margin-bottom: 16px" />
          <app-skeleton
            variant="card"
            thumbnail
            [count]="2"
            style="--nido-skeleton-height: 280px; --nido-skeleton-media-aspect-ratio: 16 / 9; --nido-skeleton-media-width: 112px"
          />
        }
        @if (error()) {
          <ion-text color="danger"
            ><p role="alert">{{ error() }}</p></ion-text
          >
        }
      </div>
    </ion-content>
  `,
  styles: `
    .banner {
      width: 100%;
      padding-block: 12px;
    }
    .banner-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .banner img {
      width: 112px;
      height: 64px;
      object-fit: cover;
      object-position: center;
      border-radius: var(--nido-radius);
    }
  `,
})
export class AdminBannersPage implements ViewWillEnter {
  protected readonly textError = textError;
  protected readonly urlError = urlError;

  private readonly admin = inject(AdminService);
  private readonly alert = inject(AlertController);

  readonly banners = signal<BannerRow[] | null>(null);
  readonly categories = PRODUCT_CATEGORIES;
  readonly busy = signal(false);
  readonly uploading = signal(false);
  readonly error = signal('');
  newImage: string[] = [];

  async ionViewWillEnter(): Promise<void> {
    this.error.set('');
    this.banners.set(null);
    try {
      await this.load();
    } catch {
      this.error.set('No se pudieron cargar los banners. Intenta abrir la página de nuevo.');
    }
  }

  private async load(): Promise<void> {
    const banners = await this.admin.banners();
    this.banners.set(banners.map(bannerRow));
  }

  async create(): Promise<void> {
    const image = this.newImage[0];
    const list = this.banners();
    if (!image || !list || this.uploading()) return;
    await this.run('No se pudo crear el banner.', async () => {
      const sortOrder = list.length ? Math.max(...list.map((banner) => banner.sort_order)) + 1 : 0;
      const banner = await this.admin.createBanner({
        image_url: image,
        link: null,
        active: true,
        sort_order: sortOrder,
      });
      this.banners.set([...list, bannerRow(banner)]);
      this.newImage = [];
    });
  }

  async setVisibility(banner: BannerRow, checked: boolean): Promise<void> {
    await this.run('No se pudo guardar el cambio.', async () => {
      this.patchBanner(banner.id, { active: checked });
      try {
        await this.admin.updateBanner(banner.id, { active: checked });
      } catch (error) {
        this.patchBanner(banner.id, { active: banner.active });
        throw error;
      }
    });
  }

  async update(banner: BannerRow, patch: Partial<BannerInput>): Promise<void> {
    if ((patch.link && urlError(patch.link)) || textError(patch.button_text, 120)) return;
    await this.run('No se pudo guardar el cambio.', async () => {
      await this.admin.updateBanner(banner.id, patch);
      this.patchBanner(banner.id, patch);
    });
  }

  categoryChanged(banner: BannerRow): boolean {
    return (
      banner.draftCategory !== (banner.category ?? null) ||
      (banner.draftCategory !== null && banner.draftButtonText.trim() !== (banner.button_text ?? ''))
    );
  }

  async saveCategory(banner: BannerRow): Promise<void> {
    await this.update(banner, {
      category: banner.draftCategory,
      button_text: banner.draftCategory ? banner.draftButtonText.trim() || null : null,
    });
  }

  private patchBanner(id: string, patch: Partial<BannerInput>): void {
    this.banners.update((list) => list?.map((row) => (row.id === id ? { ...row, ...patch } : row)) ?? null);
  }

  async move(list: BannerRow[], index: number, direction: -1 | 1): Promise<void> {
    await this.run('No se pudo cambiar el orden.', async () => {
      const neighborIndex = index + direction;
      const banner = list[index];
      const neighbor = list[neighborIndex];
      const updates = [
        this.admin.updateBanner(banner.id, { sort_order: neighbor.sort_order }),
        this.admin.updateBanner(neighbor.id, { sort_order: banner.sort_order }),
      ];
      try {
        await Promise.all(updates);
      } catch (error) {
        await Promise.allSettled(updates);
        await this.load();
        throw error;
      }
      const reordered = [...list];
      reordered[index] = { ...neighbor, sort_order: banner.sort_order };
      reordered[neighborIndex] = { ...banner, sort_order: neighbor.sort_order };
      this.banners.set(reordered);
    });
  }

  async remove(banner: BannerRow): Promise<void> {
    await this.run('No se pudo eliminar el banner.', async () => {
      const dialog = await this.alert.create({
        header: 'Eliminar banner',
        message: '¿Quieres eliminar este banner de la tienda?',
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          { text: 'Eliminar', role: 'confirm' },
        ],
      });
      await dialog.present();
      const { role } = await dialog.onDidDismiss();
      if (role !== 'confirm') return;
      await this.admin.deleteBanner(banner.id);
      this.banners.update((list) => list?.filter((row) => row.id !== banner.id) ?? null);
    });
  }

  private async run(message: string, action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await action();
    } catch {
      this.error.set(message + ' Intenta de nuevo.');
    } finally {
      this.busy.set(false);
    }
  }
}
