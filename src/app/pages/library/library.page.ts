import { Component, computed, inject, input, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon, IonSearchbar } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import { foldCaseAndAccents } from '../../core/models';
import { ToolbarComponent } from '../../shared/toolbar.component';

/**
 * Biblioteca. Sin slug: secciones raíz. Con slug: subsecciones y artículos de esa sección.
 * Portadas y títulos son públicos; el contenido requiere membresía (lo exige la ruta /articulo).
 */
@Component({
  selector: 'app-library',
  imports: [IonHeader, IonContent, IonIcon, IonButton, IonSearchbar, RouterLink, ToolbarComponent],
  template: `
    <ion-header
      ><app-toolbar [title]="current()?.name ?? 'Biblioteca'" [back]="slug() ? backUrl() : undefined"
    /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w">
        <h1 class="nido-section-title">{{ current()?.name ?? 'Biblioteca Avícola Nido' }}</h1>
        @if (sectionLinks().length) {
          <nav [class]="compactTabs() ? 'lib-tabs' : 'h-scroll'" aria-label="Secciones de la biblioteca">
            @for (s of sectionLinks(); track s.id) {
              @let active = s.id === current()?.id;
              <a
                [class]="compactTabs() ? 'lib-tab' : 'chip'"
                [class.active]="active"
                [attr.aria-current]="active ? 'page' : null"
                [routerLink]="['/biblioteca', s.slug]"
                >{{ s.name }}</a
              >
            }
          </nav>
        }

        <ion-searchbar
          class="search-box"
          aria-label="Buscar enfermedad, síntoma o línea genética"
          placeholder="Buscar enfermedad, síntoma o línea genética..."
          [value]="search()"
          (ionInput)="search.set($event.detail.value ?? '')"
        />

        @if (searching()) {
          @if (searchResults.isLoading()) {
            <p role="status">Buscando en la biblioteca…</p>
          } @else if (searchResults.error()) {
            <p role="alert">No se pudo buscar en la biblioteca.</p>
            <ion-button fill="outline" (click)="searchResults.reload()">Reintentar</ion-button>
          } @else if (!articles().length) {
            <p class="nido-card nido-empty" role="status">No encontramos artículos para esta búsqueda.</p>
          }
        }

        @for (a of articles(); track a.id) {
          <a class="nido-card article-preview" [routerLink]="['/articulo', a.slug]">
            <img
              [src]="a.cover_image || 'assets/brand/logo-vino-512.png'"
              [class.placeholder]="!a.cover_image"
              alt=""
              loading="lazy"
            />
            <span>
              <strong>{{ a.title }}</strong>
              <span class="nido-badge">
                @if (!auth.hasFullAccess()) {
                  <ion-icon name="lock-closed-outline" aria-hidden="true" /> Membresía
                } @else {
                  Artículo
                }
              </span>
            </span>
          </a>
        }

        @if (
          !searching() &&
          slug() &&
          !children().length &&
          !articles().length &&
          !sectionsRes.isLoading() &&
          !articlesRes.isLoading()
        ) {
          <div class="nido-card nido-empty">
            <ion-icon name="book-outline" aria-hidden="true" />
            <p>Pronto habrá contenido en esta sección.</p>
            <ion-button routerLink="/tienda">Ir a la tienda</ion-button>
          </div>
        }
      </main>
    </ion-content>
  `,
  styles: `
    .article-preview {
      display: flex;
      align-items: center;
      gap: 12px;
      color: var(--nido-dark);
      text-decoration: none;
    }
    .article-preview:hover,
    .lib-tab:not(.active):hover {
      color: var(--nido-wine);
    }
    .article-preview img {
      flex: 0 0 72px;
      width: 72px;
      height: 60px;
      object-fit: cover;
      border-radius: 8px;
    }
    .article-preview img.placeholder {
      object-fit: contain;
      padding: 8px;
      background: var(--nido-cream);
    }
    .article-preview strong {
      display: block;
      margin-bottom: 4px;
      font:
        500 1rem Rubik,
        sans-serif;
    }
  `,
})
export class LibraryPage {
  readonly auth = inject(AuthService);
  private readonly catalog = inject(CatalogService);

  readonly slug = input<string>();
  readonly search = signal('');
  private readonly query = computed(() => foldCaseAndAccents(this.search()).trim());
  readonly searching = computed(() => !!this.query());
  private readonly sectionsRes = resource({ loader: () => this.catalog.sections() });
  private readonly sections = computed(() => this.sectionsRes.value() ?? []);

  readonly current = computed(() => this.sections().find((s) => s.slug === this.slug()) ?? null);
  readonly children = computed(() => this.sections().filter((s) => s.parent_id === (this.current()?.id ?? null)));
  readonly sectionLinks = computed(() => {
    const current = this.current();
    const children = this.children();
    return current && !children.length
      ? this.sections().filter((section) => section.parent_id === current.parent_id)
      : children;
  });
  readonly compactTabs = computed(() => this.sectionLinks().length <= 4);
  readonly backUrl = computed(() => {
    const parent = this.sections().find((s) => s.id === this.current()?.parent_id);
    return parent ? `/biblioteca/${parent.slug}` : '/biblioteca';
  });

  private readonly articlesRes = resource({
    params: () => this.current()?.id,
    loader: ({ params }) => this.catalog.articlePreviews(params),
  });
  readonly searchResults = resource({
    params: () => this.searching() || undefined,
    loader: ({ abortSignal }) => this.catalog.searchableArticlePreviews(abortSignal),
  });
  readonly articles = computed(() => {
    if (!this.searching()) return this.articlesRes.hasValue() ? this.articlesRes.value() : [];
    if (!this.searchResults.hasValue()) return [];
    const sections = new Map(this.sections().map(({ id, name }) => [id, name]));
    const terms = this.query().split(/\s+/);
    return this.searchResults.value().filter((article) => {
      const text = foldCaseAndAccents(
        [article.title, article.slug, article.search_metadata, sections.get(article.section_id)].join(' '),
      );
      return terms.every((term) => text.includes(term));
    });
  });
}
