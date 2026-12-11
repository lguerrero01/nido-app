import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, resource, signal } from '@angular/core';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
} from '@ionic/angular';

import { BUYBACK_PRODUCTS, BUYBACK_STATUS, BuybackService } from '../../core/buyback.service';
import type { BuybackOffer, BuybackStatus } from '../../core/buyback.service';
import { ToastService } from '../../core/toast.service';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-admin-buyback',
  imports: [
    CurrencyPipe,
    DatePipe,
    IonButton,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonSegment,
    IonSegmentButton,
    IonSelect,
    IonSelectOption,
    SkeletonComponent,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Ofertas de compra" back="/admin" /></ion-header>
    <ion-content>
      <div class="max-w">
        <ion-segment scrollable [value]="filter()" (ionChange)="filter.set($any($event.detail.value))">
          <ion-segment-button value="todas"><ion-label>Todas</ion-label></ion-segment-button>
          @for (status of statuses; track status) {
            <ion-segment-button [value]="status"
              ><ion-label>{{ labels[status] }}</ion-label></ion-segment-button
            >
          }
        </ion-segment>
        @if (offers.isLoading()) {
          <app-skeleton variant="row" [count]="3" label="Cargando ofertas" style="--nido-skeleton-height: 148px" />
        } @else if (offers.hasValue()) {
          <ion-list>
            @for (offer of offers.value(); track offer.id) {
              <ion-item animate.enter="nido-enter">
                <ion-label class="ion-text-wrap">
                  <h2>{{ products[offer.product] }} · {{ offer.quantity }} {{ offer.unit }}</h2>
                  <p>{{ offer.created_at | date: 'short' }} · {{ offer.location }}</p>
                  @if (offer.expected_price_usd !== null) {
                    <p>Precio total esperado: {{ offer.expected_price_usd | currency: 'USD' }}</p>
                  }
                  @if (offer.notes) {
                    <p>{{ offer.notes }}</p>
                  }
                  <div class="nido-actions">
                    <ion-button fill="outline" [href]="'tel:' + offer.phone">Llamar al {{ offer.phone }}</ion-button>
                    <ion-select
                      cancelText="Cancelar"
                      okText="Aceptar"
                      label="Estado"
                      labelPlacement="stacked"
                      fill="outline"
                      [value]="offer.status"
                      [disabled]="busy()"
                      (ionChange)="changeStatus(offer, $event.detail.value)"
                    >
                      @for (status of statuses; track status) {
                        <ion-select-option [value]="status">{{ labels[status] }}</ion-select-option>
                      }
                    </ion-select>
                  </div>
                </ion-label>
              </ion-item>
            } @empty {
              <p class="nido-empty">No hay ofertas con este filtro.</p>
            }
          </ion-list>
        } @else {
          <p class="nido-empty" role="alert">No se pudieron cargar las ofertas.</p>
          <ion-button fill="clear" (click)="offers.reload()">Reintentar</ion-button>
        }
      </div>
    </ion-content>
  `,
})
export class AdminBuybackPage {
  private readonly service = inject(BuybackService);
  private readonly toast = inject(ToastService);

  protected readonly products = BUYBACK_PRODUCTS;
  protected readonly labels = BUYBACK_STATUS;
  protected readonly statuses = Object.keys(this.labels) as BuybackStatus[];
  protected readonly filter = signal<BuybackStatus | 'todas'>('todas');
  protected readonly busy = signal(false);
  protected readonly offers = resource({
    params: this.filter,
    loader: ({ params }) => this.service.adminOffers(params),
  });

  ionViewWillEnter(): void {
    this.offers.reload();
  }

  protected async changeStatus(offer: BuybackOffer, status: BuybackStatus): Promise<void> {
    if (this.busy() || status === offer.status) return;
    this.busy.set(true);
    let message = 'Estado de la oferta actualizado.';
    try {
      await this.service.changeStatus(offer, status);
    } catch {
      message = 'No se pudo actualizar la oferta. Revisa su estado e intenta de nuevo.';
    } finally {
      this.offers.reload();
      this.busy.set(false);
    }
    await this.toast.show(message, 2500);
  }
}
