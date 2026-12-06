import type { OnInit } from '@angular/core';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonText,
  IonTextarea,
  IonToggle,
} from '@ionic/angular';

import { AdminService } from '../../core/admin.service';
import { BIRD_VACCINES, type BirdInput } from '../../core/models';
import { textError, numberError, MAX_INTEGER, MAX_PRICE } from '../../core/validation';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

import { ImageListComponent } from './image-list.component';

@Component({
  selector: 'app-admin-bird-form',
  imports: [
    IonHeader,
    IonContent,
    IonList,
    IonItem,
    IonInput,
    IonTextarea,
    IonToggle,
    IonCheckbox,
    IonButton,
    IonText,
    FormsModule,
    ToolbarComponent,
    SkeletonComponent,
    ImageListComponent,
  ],
  styles: `
    .nido-vaccine-checklist {
      min-width: 0;
      margin-block: 12px;
    }
    .nido-vaccine-chip {
      background: var(--ion-color-light);
      color: var(--ion-text-color);
      border-radius: 20px;
      min-height: 44px;
      margin: 4px;
      padding: 4px 12px;
    }
  `,
  template: `
    <ion-header><app-toolbar [title]="isNew() ? 'Nueva ave' : 'Editar ave'" back="/admin/aves" /></ion-header>
    <ion-content class="ion-padding">
      <div class="max-w narrow">
        @if (loading()) {
          <app-skeleton variant="form" [count]="6" style="--nido-skeleton-height: 62px" />
        } @else if (ready()) {
          <ion-list animate.enter="nido-enter">
            <ion-item
              ><ion-input
                label="Raza *"
                labelPlacement="stacked"
                [(ngModel)]="form.breed"
                required
                #breedModel="ngModel"
                maxlength="120"
                [errorText]="textError(form.breed, 120, 1) ?? ''"
                [class.ion-invalid]="!!textError(form.breed, 120, 1)"
                [class.ion-touched]="breedModel.touched"
            /></ion-item>
            <ion-item>
              <ion-input
                label="Edad en semanas *"
                labelPlacement="stacked"
                type="number"
                inputmode="numeric"
                min="0"
                step="1"
                [(ngModel)]="form.age_weeks"
                required
                #ageModel="ngModel"
                [max]="maxInteger"
                [errorText]="numberError(form.age_weeks, 0, maxInteger, 0) ?? ''"
                [class.ion-invalid]="!!numberError(form.age_weeks, 0, maxInteger, 0)"
                [class.ion-touched]="ageModel.touched"
              />
            </ion-item>
            <ion-item>
              <ion-input
                label="Existencia (cantidad disponible)"
                labelPlacement="stacked"
                type="number"
                inputmode="numeric"
                min="0"
                step="1"
                [(ngModel)]="form.stock"
                required
                #stockModel="ngModel"
                [max]="maxInteger"
                [errorText]="numberError(form.stock, 0, maxInteger, 0) ?? ''"
                [class.ion-invalid]="!!numberError(form.stock, 0, maxInteger, 0)"
                [class.ion-touched]="stockModel.touched"
              />
            </ion-item>
            <fieldset class="nido-vaccine-checklist">
              <legend>Vacunas</legend>
              @for (vaccine of vaccineOptions; track vaccine) {
                <ion-item>
                  <ion-checkbox
                    [checked]="vaccines().includes(vaccine)"
                    (ionChange)="setVaccine(vaccine, $event.detail.checked)"
                    >{{ vaccine }}</ion-checkbox
                  >
                </ion-item>
              }
              <ion-item>
                <ion-input
                  label="Otra vacuna"
                  labelPlacement="stacked"
                  [(ngModel)]="otherVaccine"
                  (keydown.enter)="addVaccine()"
                  #vaccineModel="ngModel"
                  maxlength="120"
                  [errorText]="textError(otherVaccine, 120, 1) ?? ''"
                  [class.ion-invalid]="!!textError(otherVaccine, 120, 1)"
                  [class.ion-touched]="vaccineModel.touched"
                />
                <ion-button slot="end" [disabled]="textError(otherVaccine, 120, 1)" (click)="addVaccine()"
                  >Agregar</ion-button
                >
              </ion-item>
              @for (vaccine of otherVaccines(); track vaccine) {
                <button
                  type="button"
                  class="nido-vaccine-chip"
                  [attr.aria-label]="'Quitar vacuna ' + vaccine"
                  (click)="setVaccine(vaccine, false)"
                >
                  {{ vaccine }} ×
                </button>
              }
            </fieldset>
            <ion-item>
              <ion-input
                label="Precio USD, con envío *"
                labelPlacement="stacked"
                type="number"
                inputmode="decimal"
                min="0.01"
                step="0.01"
                [(ngModel)]="form.price_usd"
                required
                #priceModel="ngModel"
                [max]="maxPrice"
                [errorText]="numberError(form.price_usd, 0.01, maxPrice, 2) ?? ''"
                [class.ion-invalid]="!!numberError(form.price_usd, 0.01, maxPrice, 2)"
                [class.ion-touched]="priceModel.touched"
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
            <ion-item><ion-toggle [(ngModel)]="form.active">Visible en la tienda</ion-toggle></ion-item>
          </ion-list>
          <app-image-list
            folder="birds"
            [subject]="form.breed || 'ave'"
            [(images)]="form.images"
            (uploadingChange)="uploading.set($event)"
          />
          <ion-button
            expand="block"
            class="ion-margin-top"
            [disabled]="!valid() || saving() || uploading()"
            (click)="save()"
          >
            {{ saving() ? 'Guardando…' : 'Guardar' }}
          </ion-button>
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
export class AdminBirdFormPage implements OnInit {
  protected readonly textError = textError;
  protected readonly numberError = numberError;
  protected readonly maxInteger = MAX_INTEGER;
  protected readonly maxPrice = MAX_PRICE;

  private readonly admin = inject(AdminService);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  readonly isNew = computed(() => this.id() === 'nuevo');
  readonly loading = signal(true);
  readonly ready = signal(false);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly error = signal('');
  form: Omit<BirdInput, 'vaccines' | 'age_weeks' | 'price_usd' | 'stock'> & {
    stock: number | null;
    age_weeks: number | null;
    price_usd: number | null;
  } = {
    stock: 0,
    breed: '',
    age_weeks: null,
    price_usd: null,
    description: null,
    images: [],
    active: true,
  };
  private previousStock = 0;
  readonly vaccineOptions = BIRD_VACCINES;
  readonly vaccines = signal<string[]>([]);
  readonly otherVaccines = computed(() => this.vaccines().filter((vaccine) => !BIRD_VACCINES.includes(vaccine)));
  otherVaccine = '';

  setVaccine(vaccine: string, checked: boolean): void {
    this.vaccines.update((current) =>
      checked ? [...new Set([...current, vaccine])] : current.filter((name) => name !== vaccine),
    );
  }

  addVaccine(): void {
    const vaccine = this.otherVaccine.trim();
    if (textError(vaccine, 120, 1)) return;
    if (vaccine) this.setVaccine(vaccine, true);
    this.otherVaccine = '';
  }

  async ngOnInit(): Promise<void> {
    try {
      if (!this.isNew()) {
        const bird = await this.admin.bird(this.id());
        if (!bird) {
          this.error.set('El ave no existe.');
          return;
        }
        const { id: _id, vaccines, ...form } = bird;
        this.form = form;
        this.previousStock = bird.stock;
        this.vaccines.set([...new Set(vaccines)]);
      }
      this.ready.set(true);
    } catch {
      this.error.set('No se pudo cargar el ave. Intenta abrir el formulario de nuevo.');
    } finally {
      this.loading.set(false);
    }
  }

  valid(): boolean {
    const { breed, age_weeks, price_usd, stock, description } = this.form;
    return (
      !textError(breed, 120, 1) &&
      !textError(description, 2000) &&
      !numberError(age_weeks, 0, MAX_INTEGER, 0) &&
      !numberError(stock, 0, MAX_INTEGER, 0) &&
      !numberError(price_usd, 0.01, MAX_PRICE, 2)
    );
  }

  async save(): Promise<void> {
    if (!this.valid() || this.saving() || this.uploading()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      await this.admin.saveBird(
        this.isNew() ? null : this.id(),
        {
          ...this.form,
          breed: this.form.breed.trim(),
          age_weeks: Number(this.form.age_weeks),
          price_usd: Number(this.form.price_usd),
          description: this.form.description?.trim() || null,
          stock: Number(this.form.stock),
          vaccines: this.vaccines(),
        },
        this.previousStock,
      );
      await this.router.navigateByUrl('/admin/aves');
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'No se pudo guardar el ave. Intenta de nuevo.');
    } finally {
      this.saving.set(false);
    }
  }
}
