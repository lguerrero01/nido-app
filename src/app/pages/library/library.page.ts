import { Component, computed, inject, input, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon, IonSearchbar } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import { foldCaseAndAccents } from '../../core/models';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

/**
 * Biblioteca. Sin slug: secciones raíz y todos los artículos. Con slug: subsecciones y artículos de esa sección.
 * Portadas y títulos son públicos; el contenido requiere membresía (lo exige la ruta /articulo).
 */
@Component({
  selector: 'app-library',
  imports: [SkeletonComponent, IonHeader, IonContent, IonIcon, IonButton, IonSearchbar, RouterLink, ToolbarComponent],
  template: `
    <ion-header
      ><app-toolbar [title]="current()?.name ?? 'Biblioteca'" [back]="slug() ? backUrl() : undefined"
    /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w">
        @if (!slug()) {
          <h1 class="nido-section-title">Biblioteca Avícola Nido</h1>
        }
        @if (sectionsRes.isLoading()) {
          <app-skeleton class="library-tabs-loading" variant="chips" [count]="4" label="Cargando secciones" />
        } @else if (sectionLinks().length) {
          <nav
            animate.enter="nido-enter"
            [class]="compactTabs() ? 'lib-tabs' : 'h-scroll'"
            aria-label="Secciones de la biblioteca"
          >
            @for (s of sectionLinks(); track s.id) {
              @let active = s.id === current()?.id;
              <a
                [class]="compactTabs() ? 'lib-tab' : 'chip'"
                class="nido-interactive"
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

        @if (articleResults().isLoading() || (!searching() && sectionsRes.isLoading())) {
          <app-skeleton
            variant="row"
            [count]="3"
            style="--nido-skeleton-height: 88px"
            thumbnail
            [label]="searching() ? 'Buscando en la biblioteca' : 'Cargando artículos'"
          />
        } @else if (searching() && allArticlesRes.error()) {
          <p role="alert">No se pudo buscar en la biblioteca.</p>
          <ion-button fill="outline" (click)="allArticlesRes.reload()">Reintentar</ion-button>
        } @else if (!searching() && (sectionsRes.error() || articleResults().error())) {
          <p role="alert">No se pudo cargar la biblioteca.</p>
        } @else {
          @for (a of articles(); track a.id) {
            <a
              class="nido-card article-preview nido-interactive"
              animate.enter="nido-enter"
              [routerLink]="['/articulo', a.slug]"
            >
              @if (a.cover_image) {
                <img
                  [src]="a.cover_image"
                  alt=""
                  [attr.loading]="$first ? null : 'lazy'"
                  decoding="async"
                  width="72"
                  height="41"
                />
              } @else {
                <span class="article-placeholder" aria-hidden="true">
                  <ion-icon name="book-outline" />
                </span>
              }
              <span>
                <strong>{{ a.title }}</strong>
                @if (!auth.hasFullAccess()) {
                  <span class="nido-badge"><ion-icon name="lock-closed-outline" aria-hidden="true" /> Membresía</span>
                }
              </span>
            </a>
          } @empty {
            <div class="nido-card nido-empty" role="status">
              @if (searching()) {
                <p>No encontramos artículos para esta búsqueda.</p>
              } @else if (!slug()) {
                <p>Todavía no hay artículos publicados en la biblioteca.</p>
              } @else if (!current()) {
                <p>No encontramos esta sección. Elige otra sección o usa el buscador.</p>
              } @else {
                <ion-icon name="book-outline" aria-hidden="true" />
                @if (children().length) {
                  <p>Elige una subsección para ver sus artículos.</p>
                } @else {
                  <p>Pronto habrá contenido en esta sección.</p>
                  <ion-button routerLink="/tienda">Ir a la tienda</ion-button>
                }
              }
            </div>
          }
        }
      </main>
    </ion-content>
  `,
  styles: `
    .library-tabs-loading {
      margin-bottom: 14px;
    }
    .article-preview {
      display: flex;
      align-items: center;
      gap: 12px;
      color: var(--nido-dark);
      text-decoration: none;
    }
    .lib-tab:not(.active):hover {
      color: var(--nido-wine);
    }
    .article-preview img,
    .article-placeholder {
      flex: 0 0 72px;
      width: 72px;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      object-position: center;
      border-radius: 8px;
    }
    .article-placeholder {
      display: grid;
      place-items: center;
      background: var(--ion-background-color);
      color: var(--nido-brown);
      font-size: 1.25rem;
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
  protected readonly sectionsRes = resource({ loader: () => this.catalog.sections() });
  private readonly sections = computed(() => (this.sectionsRes.hasValue() ? this.sectionsRes.value() : []));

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

  protected readonly articlesRes = resource({
    params: () => this.current()?.id,
    loader: ({ params }) => this.catalog.articlePreviews(params),
  });
  protected readonly allArticlesRes = resource({
    params: () => this.searching() || !this.slug() || undefined,
    loader: ({ abortSignal }) => this.catalog.searchableArticlePreviews(abortSignal),
  });
  protected readonly articleResults = computed(() =>
    this.searching() || !this.slug() ? this.allArticlesRes : this.articlesRes,
  );
  readonly articles = computed(() => {
    const results = this.articleResults();
    if (!results.hasValue()) return [];
    const articles = results.value();
    if (!this.searching()) return articles;
    const sections = new Map(this.sections().map(({ id, name }) => [id, name]));
    const terms = this.query().split(/\s+/);
    return articles.filter((article) => {
      const text = foldCaseAndAccents(
        [article.title, article.slug, article.search_metadata, sections.get(article.section_id)].join(' '),
      );
      return terms.every((term) => text.includes(term));
    });
  });
}
