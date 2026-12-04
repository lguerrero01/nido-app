import { Component, computed, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import { ToolbarComponent } from '../../shared/toolbar.component';

/**
 * Biblioteca. Sin slug: secciones raíz. Con slug: subsecciones y artículos de esa sección.
 * Portadas y títulos son públicos; el contenido requiere membresía (lo exige la ruta /articulo).
 */
@Component({
  selector: 'app-library',
  imports: [IonHeader, IonContent, IonIcon, IonButton, RouterLink, ToolbarComponent],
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
          slug() && !children().length && !articles().length && !sectionsRes.isLoading() && !articlesRes.isLoading()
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
  readonly articles = computed(() => this.articlesRes.value() ?? []);
}
