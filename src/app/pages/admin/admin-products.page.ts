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
} from '@ionic/angular';
import type { ViewWillEnter } from '@ionic/angular';

import type { AdminProduct } from '../../core/admin.service';
import { AdminService } from '../../core/admin.service';
import { matchesProduct } from '../../core/models';
import { LoadingComponent } from '../../shared/loading.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-admin-products',
  imports: [
    IonHeader,
    IonContent,
    IonSearchbar,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    IonButton,
    IonIcon,
    LoadingComponent,
    RouterLink,
    CurrencyPipe,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Productos" back="/admin" /></ion-header>
    <ion-content>
      <div class="max-w">
        <div class="ion-padding-horizontal ion-padding-top">
          <ion-button routerLink="nuevo"><ion-icon slot="start" name="add-outline" />Nuevo producto</ion-button>
        </div>
        <ion-searchbar
          placeholder="Buscar por nombre o marca"
          (ionInput)="query.set($any($event.target).value ?? '')"
        />
        @if (products()) {
          <ion-list>
            @for (p of filtered(); track p.id) {
              <ion-item [routerLink]="p.id" detail>
                <ion-label>
                  <h2>{{ p.name }}</h2>
                  <p>{{ p.category }} · {{ p.brand || 'Sin marca' }} · {{ p.price_usd | currency: 'USD' }}</p>
                </ion-label>
                @if (!p.active) {
                  <ion-badge slot="end" color="light">Oculto</ion-badge>
                }
                @if (p.is_offer) {
                  <ion-badge slot="end" color="secondary">Oferta</ion-badge>
                }
              </ion-item>
            } @empty {
              <p class="nido-empty">
                {{
                  query()
                    ? 'Ningún producto coincide con la búsqueda.'
                    : 'Todavía no cargaste productos. Empieza con "Nuevo producto".'
                }}
              </p>
            }
          </ion-list>
        } @else {
          <app-loading />
        }
      </div>
    </ion-content>
  `,
})
export class AdminProductsPage implements ViewWillEnter {
  private readonly admin = inject(AdminService);

  /** null hasta la primera carga. */
  readonly products = signal<AdminProduct[] | null>(null);
  readonly query = signal('');

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const all = this.products() ?? [];
    return q ? all.filter((p) => matchesProduct(p, q)) : all;
  });

  // Ionic deja la página en memoria: se recarga al volver del formulario.
  async ionViewWillEnter(): Promise<void> {
    this.products.set(await this.admin.products());
  }
}
