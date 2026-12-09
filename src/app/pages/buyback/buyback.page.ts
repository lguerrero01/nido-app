import { DatePipe } from '@angular/common';
import { Component, inject, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonChip,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTextarea,
} from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { BUYBACK_PRODUCTS, BUYBACK_STATUS, BuybackService } from '../../core/buyback.service';
import type { BuybackProduct } from '../../core/buyback.service';
import { normalizeVenezuelanPhone } from '../../core/phone';
import { buybackOfferError, MAX_INTEGER, MAX_PRICE } from '../../core/validation';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-buyback',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    IonButton,
    IonChip,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonSelect,
    IonSelectOption,
    IonText,
    IonTextarea,
    SkeletonComponent,
    ToolbarComponent,
  ],
  templateUrl: './buyback.page.html',
  styles: `
    .intro {
      color: var(--nido-brown);
    }
    .form-group {
      display: grid;
      gap: 12px;
    }
  `,
})
export class BuybackPage {
  protected readonly auth = inject(AuthService);
  private readonly service = inject(BuybackService);

  protected readonly products = BUYBACK_PRODUCTS;
  protected readonly statuses = BUYBACK_STATUS;
  protected readonly maxQuantity = MAX_INTEGER;
  protected readonly maxPrice = MAX_PRICE;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly sent = signal(false);
  protected readonly offers = resource({
    params: () => this.auth.session()?.user.id,
    loader: ({ params }) => this.service.myOffers(params),
  });

  protected product: BuybackProduct = 'huevos';
  protected eggUnit: 'cartones' | 'unidades' = 'cartones';
  protected draft = this.emptyDraft();

  ionViewWillEnter(): void {
    this.offers.reload();
  }

  protected async submit(): Promise<void> {
    if (!this.auth.isLoggedIn() || this.busy()) return;

    this.sent.set(false);
    const validationError = buybackOfferError(this.draft);
    const phone = normalizeVenezuelanPhone(this.draft.phone);
    if (validationError || !phone || this.draft.quantity === null) {
      this.error.set(validationError ?? 'Revisa los datos de la oferta.');
      return;
    }

    this.error.set('');
    this.busy.set(true);
    try {
      await this.service.submit({
        product: this.product,
        unit: this.product === 'aves' ? 'aves' : this.eggUnit,
        quantity: this.draft.quantity,
        expected_price_usd: this.draft.price,
        location: this.draft.location.trim(),
        phone,
        notes: this.draft.notes.trim() || null,
      });
      this.draft = this.emptyDraft();
      this.sent.set(true);
      this.offers.reload();
    } catch (error) {
      this.error.set(
        (error as { code?: string })?.code === 'P0001'
          ? 'Puedes enviar hasta 5 ofertas cada 24 horas.'
          : 'No se pudo enviar la oferta. Intenta de nuevo.',
      );
    } finally {
      this.busy.set(false);
    }
  }

  private emptyDraft() {
    return { quantity: null as number | null, price: null as number | null, location: '', phone: '', notes: '' };
  }
}
