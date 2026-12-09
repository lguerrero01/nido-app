import { Component, inject, resource, signal, viewChild } from '@angular/core';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonInput,
  IonText,
} from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import type { MembershipPlan } from '../../core/models';
import { referenceError, normalizeReference } from '../../core/validation';
import { PaymentSelectorComponent } from '../../shared/payment-selector.component';
import { PriceComponent } from '../../shared/price.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-membership',
  imports: [
    SkeletonComponent,
    IonHeader,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonButton,
    IonInput,
    IonText,
    PriceComponent,
    ToolbarComponent,
    PaymentSelectorComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Membresía" /></ion-header>
    <ion-content class="ion-padding">
      <div class="max-w narrow nido-card">
        <h1 class="nido-section-title">Membresía</h1>
        @if (auth.trialLabel(); as trialLabel) {
          <ion-text color="success">
            <p>{{ trialLabel }}</p>
          </ion-text>
        }
        @if (auth.hasFullAccess() && !auth.trialLabel()) {
          <ion-text color="success"><h2>Tu membresía está activa. Tienes acceso a todo Nido.</h2></ion-text>
        } @else {
          <p>Activa una membresía para acceder a la biblioteca, las herramientas y la asesoría.</p>
          @if (plans.isLoading()) {
            <app-skeleton variant="grid" [count]="2" class="plans-loading" label="Cargando planes" />
          } @else if (plans.error()) {
            <p role="alert">No se pudieron cargar los planes.</p>
          } @else if (plans.hasValue()) {
            <div class="nido-grid">
              @for (p of plans.value(); track p.id) {
                <ion-card
                  class="nido-card plan"
                  animate.enter="nido-enter"
                  [class.selected]="selected()?.id === p.id"
                  (click)="selectPlan(p)"
                  button
                >
                  <ion-card-header
                    ><ion-card-title>{{ p.name }}</ion-card-title></ion-card-header
                  >
                  <ion-card-content
                    ><app-price [usd]="p.price_usd" /> / {{ p.code === 'anual' ? 'año' : 'mes' }}</ion-card-content
                  >
                </ion-card>
              }
            </div>
          }

          @if (selected(); as plan) {
            <app-payment-selector #payment [usd]="plan.price_usd" [disabled]="busy() || sent()" />
            @let paymentError = referenceError(reference, payment.referenceKind());
            <div class="form-group">
              <ion-input
                mode="md"
                fill="outline"
                [label]="payment.referenceLabel()"
                labelPlacement="stacked"
                [value]="reference"
                (ionInput)="updateReference($event, payment.referenceKind())"
                (ionBlur)="referenceTouched = true"
                [disabled]="busy() || sent()"
                [maxlength]="payment.referenceKind() === 'binance' ? 66 : 20"
                [inputmode]="payment.referenceKind() === 'binance' ? 'text' : 'numeric'"
                [pattern]="payment.referenceKind() === 'binance' ? '' : '[0-9]{4,20}'"
                autocomplete="off"
                required
                [errorText]="paymentError ?? ''"
                [class.ion-invalid]="!!paymentError"
                [class.ion-touched]="referenceTouched"
              />
            </div>
            <ion-button
              expand="block"
              [disabled]="busy() || sent() || !payment.payableKind() || paymentError"
              (click)="request(plan, payment)"
              >{{ busy() ? 'Enviando…' : 'Enviar pago del plan ' + plan.name }}</ion-button
            >
          }
          @if (sent()) {
            <ion-text color="tertiary"
              ><p>Recibimos tu pago. Activaremos tu membresía apenas lo confirmemos.</p></ion-text
            >
          }
          @if (error()) {
            <ion-text color="danger"
              ><p>{{ error() }}</p></ion-text
            >
          }
        }
      </div>
    </ion-content>
  `,
  styles: `
    .plans-loading {
      --nido-skeleton-grid: repeat(auto-fill, minmax(160px, 1fr));
      --nido-skeleton-height: 108px;
      --nido-skeleton-gap: 12px;
    }
    .selected {
      outline: 3px solid var(--nido-wine);
    }
    .plan {
      margin: 4px;
      padding: 0;
    }
  `,
})
export class MembershipPage {
  readonly referenceError = referenceError;

  readonly auth = inject(AuthService);
  private readonly catalog = inject(CatalogService);
  private readonly payment = viewChild(PaymentSelectorComponent);

  readonly plans = resource({ loader: () => this.catalog.plans() });
  readonly selected = signal<MembershipPlan | null>(null);
  readonly sent = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  reference = '';

  referenceTouched = false;

  updateReference(event: Event, kind: Parameters<typeof referenceError>[1]): void {
    const input = event.target as HTMLIonInputElement;
    const value = String(input.value ?? '');
    this.reference = normalizeReference(value, kind);
    if (this.reference !== value) input.value = this.reference;
  }

  ionViewWillEnter(): void {
    this.payment()?.reload();
  }

  selectPlan(plan: MembershipPlan): void {
    if (!this.busy() && !this.sent()) this.selected.set(plan);
  }

  async request(plan: MembershipPlan, payment: PaymentSelectorComponent): Promise<void> {
    const kind = payment.payableKind();
    if (this.busy() || this.sent() || !kind || referenceError(this.reference, kind)) return;

    this.error.set('');
    this.busy.set(true);
    try {
      await this.catalog.requestSubscription(plan.id, this.reference.trim(), kind);
      this.sent.set(true);
    } catch {
      this.error.set('No se pudo registrar el pago. Intenta de nuevo.');
    } finally {
      this.busy.set(false);
    }
  }
}
