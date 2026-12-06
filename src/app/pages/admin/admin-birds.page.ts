import { CurrencyPipe } from '@angular/common';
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
  IonSearchbar,
  IonText,
} from '@ionic/angular';
import type { ViewWillEnter } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline } from 'ionicons/icons';

import { AdminService } from '../../core/admin.service';
import type { AdminBird } from '../../core/models';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

addIcons({ addOutline });

@Component({
  selector: 'app-admin-birds',
  imports: [
    IonHeader,
    IonContent,
    IonSearchbar,
    IonText,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    IonButton,
    IonIcon,
    SkeletonComponent,
    RouterLink,
    CurrencyPipe,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Aves en venta" back="/admin" /></ion-header>
    <ion-content>
      <div class="max-w">
        <div class="ion-padding-horizontal ion-padding-top">
          <ion-button routerLink="nuevo"><ion-icon slot="start" name="add-outline" />Nueva ave</ion-button>
        </div>
        <ion-searchbar placeholder="Buscar por raza" (ionInput)="query.set($event.detail.value ?? '')" />
        @if (error()) {
          <ion-text color="danger"
            ><p class="ion-padding-horizontal" role="alert">{{ error() }}</p></ion-text
          >
        } @else if (birds()) {
          <ion-list>
            @for (p of filtered(); track p.id) {
              <ion-item animate.enter="nido-enter" [routerLink]="p.id" detail>
                <ion-label>
                  <h2>{{ p.breed }}</h2>
                  <p>{{ p.age_weeks }} sem. · {{ p.price_usd | currency: 'USD' }} · Disponibles: {{ p.stock }}</p>
                </ion-label>
                @if (!p.active) {
                  <ion-badge slot="end" color="light">Oculto</ion-badge>
                }
              </ion-item>
            } @empty {
              <p class="nido-empty">
                {{
                  query()
                    ? 'Ninguna raza coincide con la búsqueda.'
                    : 'Todavía no hay aves registradas. Empieza con "Nueva ave".'
                }}
              </p>
            }
          </ion-list>
        } @else {
          <app-skeleton variant="row" [count]="4" style="--nido-skeleton-height: 58px" />
        }
      </div>
    </ion-content>
  `,
})
export class AdminBirdsPage implements ViewWillEnter {
  private readonly admin = inject(AdminService);

  /** null hasta la primera carga. */
  readonly birds = signal<AdminBird[] | null>(null);
  readonly query = signal('');
  readonly error = signal('');

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const all = this.birds() ?? [];
    return q ? all.filter((p) => p.breed.toLowerCase().includes(q)) : all;
  });

  // Ionic deja la página en memoria: se recarga al volver del formulario.
  async ionViewWillEnter(): Promise<void> {
    this.error.set('');
    this.birds.set(null);
    try {
      this.birds.set(await this.admin.birds());
    } catch {
      this.error.set('No se pudieron cargar las aves. Intenta de nuevo al volver a esta página.');
    }
  }
}
