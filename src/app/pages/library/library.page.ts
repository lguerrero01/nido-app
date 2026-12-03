import { Component, computed, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonCard,
  IonCardHeader,
  IonCardTitle,
} from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import { ToolbarComponent } from '../../shared/toolbar.component';

/**
 * Biblioteca. Sin slug: secciones raíz. Con slug: subsecciones y artículos de esa sección.
 * Portadas y títulos son públicos; el contenido requiere membresía (lo exige la ruta /articulo).
 */
@Component({
  selector: 'app-library',
  imports: [
    IonHeader,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonIcon,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    RouterLink,
    ToolbarComponent,
  ],
  template: `
    <ion-header
      ><app-toolbar [title]="current()?.name ?? 'Biblioteca'" [back]="slug() ? backUrl() : undefined"
    /></ion-header>
    <ion-content>
      <div class="max-w">
        @if (children().length) {
          <ion-list>
            @for (s of children(); track s.id) {
              <ion-item [routerLink]="['/biblioteca', s.slug]">
                <ion-label>{{ s.name }}</ion-label>
              </ion-item>
            }
          </ion-list>
        }

        @if (articles().length) {
          <div class="nido-grid ion-padding">
            @for (a of articles(); track a.id) {
              <ion-card [routerLink]="['/articulo', a.slug]" button>
                <img
                  [src]="a.cover_image || 'assets/logo.svg'"
                  [class.placeholder]="!a.cover_image"
                  [alt]="a.title"
                  loading="lazy"
                />
                <ion-card-header>
                  <ion-card-title>
                    @if (!auth.hasFullAccess()) {
                      <ion-icon name="lock-closed-outline" />
                    }
                    {{ a.title }}
                  </ion-card-title>
                </ion-card-header>
              </ion-card>
            }
          </div>
        }

        @if (slug() && !children().length && !articles().length) {
          <p class="ion-padding ion-text-center">Pronto habrá contenido en esta sección.</p>
        }
      </div>
    </ion-content>
  `,
  styles: `
    ion-card {
      margin: 0;
    }
    img {
      aspect-ratio: 4 / 3;
      object-fit: cover;
      width: 100%;
      background: var(--nido-cream);
    }
    img.placeholder {
      object-fit: contain;
      padding: 20%;
    }
    ion-card-title {
      font-size: 1rem;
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
