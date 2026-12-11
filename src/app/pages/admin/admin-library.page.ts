import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBadge,
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonSelect,
  IonSelectOption,
  IonText,
} from '@ionic/angular';
import type { ViewWillEnter } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline } from 'ionicons/icons';

import { AdminService } from '../../core/admin.service';
import { CatalogService } from '../../core/catalog.service';
import type { AdminArticle, LibrarySection } from '../../core/models';
import { librarySectionOptions } from '../../core/models';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

addIcons({ addOutline });

@Component({
  selector: 'app-admin-library',
  imports: [
    IonHeader,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    IonButton,
    IonIcon,
    IonSelect,
    IonSelectOption,
    IonText,
    SkeletonComponent,
    RouterLink,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Biblioteca" back="/admin" /></ion-header>
    <ion-content>
      <div class="max-w">
        @if (!sections() && !error()) {
          <app-skeleton variant="form" label="Cargando secciones" />
        } @else if (options().length) {
          <ion-item>
            <ion-select
              cancelText="Cancelar"
              okText="Aceptar"
              label="Sección"
              labelPlacement="stacked"
              [value]="sectionId()"
              (ionChange)="loadArticles($event.detail.value)"
            >
              @for (section of options(); track section.id) {
                <ion-select-option [value]="section.id">{{ section.label }}</ion-select-option>
              }
            </ion-select>
          </ion-item>
          <div class="ion-padding-horizontal ion-padding-top">
            <ion-button routerLink="nuevo" [queryParams]="{ section: sectionId() }">
              <ion-icon slot="start" name="add-outline" />Nuevo artículo
            </ion-button>
          </div>
        }
        @if (error()) {
          <ion-text color="danger"
            ><p class="ion-padding-horizontal" role="alert">{{ error() }}</p></ion-text
          >
        } @else if (articles(); as list) {
          @if (!options().length) {
            <p class="nido-empty">Todavía no hay secciones disponibles para crear artículos.</p>
          } @else {
            <ion-list>
              @for (article of list; track article.id) {
                <ion-item animate.enter="nido-enter" [routerLink]="article.id" detail>
                  <ion-label>{{ article.title }}</ion-label>
                  @if (!article.published) {
                    <ion-badge slot="end" color="light">Borrador</ion-badge>
                  }
                </ion-item>
              } @empty {
                <p class="nido-empty">
                  Esta sección todavía no tiene artículos. Puedes crear uno con «Nuevo artículo».
                </p>
              }
            </ion-list>
          }
        } @else {
          <app-skeleton variant="row" [count]="4" style="--nido-skeleton-height: 48px" />
        }
      </div>
    </ion-content>
  `,
})
export class AdminLibraryPage implements ViewWillEnter {
  private readonly admin = inject(AdminService);
  private readonly catalog = inject(CatalogService);
  private articleRequest = 0;

  readonly sections = signal<LibrarySection[] | null>(null);
  readonly options = computed(() => librarySectionOptions(this.sections() ?? []));
  readonly sectionId = signal('');
  readonly articles = signal<Pick<AdminArticle, 'id' | 'title' | 'published'>[] | null>(null);
  readonly error = signal('');

  async ionViewWillEnter(): Promise<void> {
    this.error.set('');
    try {
      const sections = this.sections() ?? (await this.catalog.sections());
      if (!this.sections()) this.sections.set(sections);
      const selected = sections.some((section) => section.id === this.sectionId());
      const id = selected ? this.sectionId() : this.options()[0]?.id;
      if (id) {
        await this.loadArticles(id);
      } else {
        this.sectionId.set('');
        this.articles.set([]);
      }
    } catch {
      this.error.set('No se pudieron cargar las secciones. Intenta abrir la biblioteca de nuevo.');
    }
  }

  async loadArticles(id: string): Promise<void> {
    const request = ++this.articleRequest;
    if (id !== this.sectionId()) this.articles.set(null);
    this.sectionId.set(id);
    this.error.set('');
    try {
      const articles = await this.admin.articles(id);
      if (request === this.articleRequest) this.articles.set(articles);
    } catch {
      if (request === this.articleRequest) {
        this.error.set('No se pudieron cargar los artículos. Intenta seleccionar la sección de nuevo.');
      }
    }
  }
}
