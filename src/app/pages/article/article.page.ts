import { Component, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon } from '@ionic/angular';

import { CatalogService } from '../../core/catalog.service';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-article',
  imports: [IonHeader, IonContent, IonIcon, IonButton, RouterLink, ToolbarComponent],
  template: `
    <ion-header><app-toolbar [title]="article.value()?.title ?? 'Biblioteca'" back="/biblioteca" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w article-shell">
        @if (article.value(); as a) {
          <article class="nido-card">
            @if (a.cover_image) {
              <img class="cover" [src]="a.cover_image" [alt]="a.title" />
            }
            <h1 class="nido-section-title">{{ a.title }}</h1>
            <div class="body">{{ a.body }}</div>
            @if (a.images.length) {
              <div class="gallery">
                @for (img of a.images; track img) {
                  <img [src]="img" [alt]="a.title" />
                }
              </div>
            }
          </article>
        } @else if (!article.isLoading()) {
          <div class="nido-card nido-empty">
            <ion-icon name="book-outline" aria-hidden="true" />
            <p>Artículo no encontrado.</p>
            <ion-button routerLink="/tienda">Ir a la tienda</ion-button>
          </div>
        }
      </main>
    </ion-content>
  `,
  styles: `
    .cover {
      width: 100%;
      max-height: 360px;
      object-fit: cover;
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
      aspect-ratio: 4 / 3;
      object-fit: cover;
      border-radius: 8px;
    }
  `,
})
export class ArticlePage {
  private readonly catalog = inject(CatalogService);

  readonly slug = input.required<string>();
  readonly article = resource({ params: this.slug, loader: ({ params }) => this.catalog.article(params) });
}
