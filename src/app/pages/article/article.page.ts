import { Component, computed, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon } from '@ionic/angular';

import { CatalogService } from '../../core/catalog.service';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-article',
  imports: [SkeletonComponent, IonHeader, IonContent, IonIcon, IonButton, RouterLink, ToolbarComponent],
  template: `
    <ion-header><app-toolbar [title]="currentArticle()?.title ?? 'Biblioteca'" back="/biblioteca" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w article-shell">
        @if (article.isLoading()) {
          <app-skeleton variant="article" label="Cargando artículo" />
        } @else if (currentArticle(); as a) {
          <article
            class="nido-card article-content"
            animate.enter="nido-enter"
            (copy)="$event.preventDefault()"
            (cut)="$event.preventDefault()"
            (contextmenu)="$event.preventDefault()"
            (selectstart)="$event.preventDefault()"
            (dragstart)="$event.preventDefault()"
          >
            @if (a.cover_image) {
              <img class="cover" [src]="a.cover_image" [alt]="a.title" decoding="async" />
            }
            <div class="body">{{ a.body }}</div>
            @if (a.images.length) {
              <div class="gallery">
                @for (img of a.images; track img) {
                  <img [src]="img" [alt]="a.title" loading="lazy" decoding="async" />
                }
              </div>
            }
          </article>
        } @else {
          <div class="nido-card nido-empty">
            <ion-icon name="book-outline" aria-hidden="true" />
            <p>{{ article.error() ? 'No se pudo cargar el artículo.' : 'Artículo no encontrado.' }}</p>
            <ion-button routerLink="/tienda">Ir a la tienda</ion-button>
          </div>
        }
      </main>
    </ion-content>
  `,
  styles: `
    .article-content {
      -webkit-user-select: none;
      user-select: none;
      -webkit-touch-callout: none;
    }
    .cover {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      object-position: center;
      border-radius: 12px;
    }
    .article-shell {
      max-width: 760px;
    }
    .body {
      white-space: pre-line;
      line-height: 1.6;
    }
    .gallery {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(200px, 100%), 1fr));
      gap: 8px;
      margin-top: 16px;
    }
    .gallery img {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      object-position: center;
      border-radius: 8px;
    }
  `,
})
export class ArticlePage {
  private readonly catalog = inject(CatalogService);

  readonly slug = input.required<string>();
  readonly article = resource({ params: this.slug, loader: ({ params }) => this.catalog.article(params) });
  readonly currentArticle = computed(() => (this.article.hasValue() ? this.article.value() : null));
}
