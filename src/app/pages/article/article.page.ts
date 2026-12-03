import { Component, inject, input, resource } from '@angular/core';
import { IonContent, IonHeader, IonText } from '@ionic/angular';

import { CatalogService } from '../../core/catalog.service';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-article',
  imports: [IonHeader, IonContent, IonText, ToolbarComponent],
  template: `
    <ion-header><app-toolbar [title]="article.value()?.title ?? 'Biblioteca'" back="/biblioteca" /></ion-header>
    <ion-content>
      <article class="max-w ion-padding">
        @if (article.value(); as a) {
          @if (a.cover_image) {
            <img class="cover" [src]="a.cover_image" [alt]="a.title" />
          }
          <h1>{{ a.title }}</h1>
          <div class="body">{{ a.body }}</div>
          @if (a.images.length) {
            <div class="gallery">
              @for (img of a.images; track img) {
                <img [src]="img" [alt]="a.title" />
              }
            </div>
          }
        } @else if (!article.isLoading()) {
          <ion-text color="medium"><p>Artículo no encontrado.</p></ion-text>
        }
      </article>
    </ion-content>
  `,
  styles: `
    .cover {
      width: 100%;
      max-height: 360px;
      object-fit: cover;
      border-radius: 12px;
    }
    h1 {
      color: var(--nido-wine);
    }
    .body {
      white-space: pre-line;
      line-height: 1.6;
    }
    .gallery {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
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
