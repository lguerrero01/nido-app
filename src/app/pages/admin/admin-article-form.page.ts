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

import { AdminService } from '../../core/admin.service';
import { CatalogService } from '../../core/catalog.service';
import type { ArticleInput } from '../../core/models';
import { librarySectionOptions, slugify } from '../../core/models';
import { textError, numberError, slugError, MAX_INTEGER } from '../../core/validation';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

import { ImageListComponent } from './image-list.component';

@Component({
  selector: 'app-admin-article-form',
  imports: [
    IonHeader,
    IonContent,
    IonList,
    IonItem,
    IonInput,
    IonTextarea,
    IonToggle,
    IonSelect,
    IonSelectOption,
    IonButton,
    IonText,
    FormsModule,
    ToolbarComponent,
    SkeletonComponent,
    ImageListComponent,
  ],
  template: `
    <ion-header
      ><app-toolbar [title]="isNew() ? 'Nuevo artículo' : 'Editar artículo'" back="/admin/biblioteca"
    /></ion-header>
    <ion-content class="ion-padding">
      <div class="max-w narrow">
        @if (loading()) {
          <app-skeleton variant="form" [count]="7" style="--nido-skeleton-height: 62px" />
        } @else if (ready()) {
          <ion-list animate.enter="nido-enter">
            <ion-item>
              <ion-select
                cancelText="Cancelar"
                okText="Aceptar"
                label="Sección *"
                labelPlacement="stacked"
                [(ngModel)]="form.section_id"
              >
                @for (section of options(); track section.id) {
                  <ion-select-option [value]="section.id">{{ section.label }}</ion-select-option>
                }
              </ion-select>
            </ion-item>
            <ion-item>
              <ion-input
                label="Título *"
                labelPlacement="stacked"
                [ngModel]="form.title"
                (ngModelChange)="setTitle($event)"
                required
                #titleModel="ngModel"
                maxlength="120"
                required
                [errorText]="textError(form.title, 120, 1) ?? ''"
                [class.ion-invalid]="!!textError(form.title, 120, 1)"
                [class.ion-touched]="titleModel.touched"
              />
            </ion-item>
            <ion-item>
              <ion-input
                label="Slug *"
                labelPlacement="stacked"
                [ngModel]="form.slug"
                (ngModelChange)="setSlug($event)"
                required
                #slugModel="ngModel"
                maxlength="120"
                required
                [errorText]="slugError(form.slug) ?? ''"
                [class.ion-invalid]="!!slugError(form.slug)"
                [class.ion-touched]="slugModel.touched"
              />
            </ion-item>
            <ion-item>
              <ion-textarea
                label="Cuerpo"
                labelPlacement="stacked"
                [autoGrow]="true"
                rows="10"
                [(ngModel)]="form.body"
                #bodyModel="ngModel"
                maxlength="50000"
                [errorText]="textError(form.body, 50000) ?? ''"
                [class.ion-invalid]="!!textError(form.body, 50000)"
                [class.ion-touched]="bodyModel.touched"
              />
            </ion-item>
            <ion-item>
              <ion-input
                label="Orden"
                labelPlacement="stacked"
                type="number"
                step="1"
                [(ngModel)]="form.sort_order"
                #sortModel="ngModel"
                inputmode="numeric"
                min="0"
                [max]="maxInteger"
                [errorText]="numberError(form.sort_order ?? 0, 0, maxInteger, 0) ?? ''"
                [class.ion-invalid]="!!numberError(form.sort_order ?? 0, 0, maxInteger, 0)"
                [class.ion-touched]="sortModel.touched"
              />
            </ion-item>
            <ion-item><ion-toggle [(ngModel)]="form.published">Publicado</ion-toggle></ion-item>
          </ion-list>
          <app-image-list
            folder="library"
            label="Portada"
            [multiple]="false"
            [(images)]="cover"
            (uploadingChange)="setUploading($event)"
          />
          <app-image-list
            folder="library"
            label="Galería"
            [subject]="form.title || 'artículo'"
            [(images)]="form.images"
            (uploadingChange)="setUploading($event)"
          />
          <ion-button
            expand="block"
            class="ion-margin-top"
            [disabled]="!valid() || saving() || uploading() > 0"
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
export class AdminArticleFormPage implements OnInit {
  protected readonly textError = textError;
  protected readonly slugError = slugError;
  protected readonly numberError = numberError;
  protected readonly maxInteger = MAX_INTEGER;

  private readonly admin = inject(AdminService);
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);
  private slugEdited = false;

  readonly id = input.required<string>();
  readonly section = input<string>();
  readonly isNew = computed(() => this.id() === 'nuevo');
  readonly options = signal<ReturnType<typeof librarySectionOptions>>([]);
  readonly loading = signal(true);
  readonly ready = signal(false);
  readonly saving = signal(false);
  readonly uploading = signal(0);
  readonly error = signal('');
  cover: string[] = [];
  form: Omit<ArticleInput, 'cover_image' | 'sort_order'> & { sort_order: number | null } = {
    section_id: '',
    title: '',
    slug: '',
    images: [],
    body: '',
    sort_order: 0,
    published: false,
  };

  async ngOnInit(): Promise<void> {
    try {
      const [sections, article] = await Promise.all([
        this.catalog.sections(),
        this.isNew() ? Promise.resolve(null) : this.admin.article(this.id()),
      ]);
      this.options.set(librarySectionOptions(sections));
      if (article) {
        const { id: _id, cover_image, ...form } = article;
        this.form = form;
        this.cover = cover_image ? [cover_image] : [];
      } else if (this.isNew()) {
        const selected = this.options().find((section) => section.id === this.section());
        this.form.section_id = selected?.id ?? '';
      } else {
        this.error.set('El artículo no existe.');
        return;
      }
      this.ready.set(true);
    } catch {
      this.error.set('No se pudo cargar el formulario. Intenta abrirlo de nuevo.');
    } finally {
      this.loading.set(false);
    }
  }

  setTitle(title: string): void {
    this.form.title = title;
    if (this.isNew() && !this.slugEdited) {
      this.form.slug = slugify(title);
    }
  }

  setSlug(slug: string): void {
    this.slugEdited = true;
    this.form.slug = slug;
  }

  setUploading(uploading: boolean): void {
    this.uploading.update((count) => count + (uploading ? 1 : -1));
  }

  valid(): boolean {
    return (
      !!this.form.section_id &&
      !textError(this.form.title, 120, 1) &&
      !slugError(this.form.slug) &&
      !textError(this.form.body, 50000) &&
      !numberError(this.form.sort_order ?? 0, 0, MAX_INTEGER, 0)
    );
  }

  async save(): Promise<void> {
    if (!this.valid() || this.saving() || this.uploading()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      await this.admin.saveArticle(this.isNew() ? null : this.id(), {
        ...this.form,
        title: this.form.title.trim(),
        slug: this.form.slug.trim(),
        body: this.form.body.trim(),
        cover_image: this.cover[0] ?? null,
        sort_order: this.form.sort_order ?? 0,
      });
      await this.router.navigateByUrl('/admin/biblioteca');
    } catch (error) {
      const duplicate = typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
      this.error.set(
        duplicate
          ? 'Ya existe un artículo con ese slug. Elige otro.'
          : 'No se pudo guardar el artículo. Intenta de nuevo.',
      );
    } finally {
      this.saving.set(false);
    }
  }
}
