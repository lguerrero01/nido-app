import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
import { PriceComponent } from '../../shared/price.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-membership',
  imports: [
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
    FormsModule,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Membresía" /></ion-header>
    <ion-content class="ion-padding">
      <div class="max-w narrow nido-card">
        <h1 class="nido-section-title">Membresía</h1>
        @if (auth.hasFullAccess()) {
          <ion-text color="success"><h2>Tu membresía está activa. Tienes acceso a todo Nido.</h2></ion-text>
        } @else {
          <p>Para acceder a la biblioteca, herramientas, asesoría y compras necesitas una membresía.</p>
          <div class="nido-grid">
            @for (p of plans(); track p.id) {
              <ion-card
                class="nido-card plan"
                [class.selected]="selected()?.id === p.id"
                (click)="selected.set(p)"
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

          @if (selected(); as plan) {
            <!-- TODO: integrar pasarela de pago. Por ahora se registra la referencia y el admin activa el plan. -->
            <div class="form-group">
              <ion-input
                mode="md"
                fill="outline"
                label="Referencia de pago"
                labelPlacement="stacked"
                [(ngModel)]="reference"
                placeholder="N° de transferencia / pago móvil"
              />
            </div>
            <ion-button expand="block" [disabled]="!reference || sent()" (click)="request(plan)"
              >Enviar pago del plan {{ plan.name }}</ion-button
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
  readonly auth = inject(AuthService);
  private readonly catalog = inject(CatalogService);

  readonly plans = signal<MembershipPlan[]>([]);
  readonly selected = signal<MembershipPlan | null>(null);
  readonly sent = signal(false);
  readonly error = signal('');
  reference = '';

  constructor() {
    this.catalog.plans().then((p) => this.plans.set(p));
  }

  async request(plan: MembershipPlan): Promise<void> {
    this.error.set('');
    try {
      await this.catalog.requestSubscription(plan.id, this.reference);
      this.sent.set(true);
    } catch {
      this.error.set('No se pudo registrar el pago. Intenta de nuevo.');
    }
  }
}
