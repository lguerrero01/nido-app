import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon, IonInput, IonTextarea, IonThumbnail } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { CatalogService } from '../../core/catalog.service';
import { OrdersService, type DeliveryCoordinates } from '../../core/orders.service';
import { ToastService } from '../../core/toast.service';
import { referenceError, normalizeReference, textError, numberError, MAX_INTEGER } from '../../core/validation';
import { BirdQuantityComponent } from '../../shared/bird-quantity.component';
import { PaymentSelectorComponent } from '../../shared/payment-selector.component';
import { PriceComponent } from '../../shared/price.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-cart',
  imports: [
    IonHeader,
    IonContent,
    IonThumbnail,
    IonButton,
    IonIcon,
    IonInput,
    IonTextarea,
    FormsModule,
    RouterLink,
    ToolbarComponent,
    PriceComponent,
    PaymentSelectorComponent,
    BirdQuantityComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Carrito" back="/tienda" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow">
        @if (cart.items().length) {
          @for (i of cart.items(); track i.kind + ':' + i.id) {
            <article class="nido-card cart-row" animate.enter="nido-enter">
              @if (i.image) {
                <ion-thumbnail
                  ><img [src]="i.image" alt="" [attr.loading]="$index > 1 ? 'lazy' : null" decoding="async"
                /></ion-thumbnail>
              }
              <div class="cart-details">
                <h2>{{ i.name }}</h2>
                <span>{{ i.qty }} × </span><app-price [usd]="i.price_usd" />
                @if (quantityError(i.qty); as message) {
                  <p role="alert" class="nido-field-error">{{ message }}</p>
                }
                @if (i.kind === 'bird' && stockReady()) {
                  <app-bird-quantity
                    [name]="i.name"
                    [stock]="i.stock ?? 0"
                    [quantity]="i.qty"
                    [disabled]="busy()"
                    (quantityChange)="cart.setBirdQuantity(i, $event)"
                  />
                  @if (i.stock && i.qty > i.stock) {
                    <p role="status">Reduce la cantidad para confirmar el pedido.</p>
                  }
                }
              </div>
              <ion-button
                fill="clear"
                color="danger"
                [disabled]="busy()"
                (click)="cart.remove(i)"
                [attr.aria-label]="'Quitar del carrito: ' + i.name"
              >
                <ion-icon slot="icon-only" name="trash-outline" />
              </ion-button>
            </article>
          }
          <div class="nido-card cart-row total">
            <strong>Total estimado (envío incluido)</strong><app-price [usd]="cart.total()" />
          </div>
          @if (stockError()) {
            <p role="alert">No se pudo consultar la existencia de aves.</p>
            <ion-button fill="outline" (click)="refreshStock()">Reintentar</ion-button>
          }
          <form class="nido-card" (ngSubmit)="confirm(payment)">
            <h2 class="nido-section-title">Entrega</h2>
            <div class="form-group">
              <ion-textarea
                mode="md"
                fill="outline"
                label="Dirección de entrega"
                labelPlacement="stacked"
                name="address"
                [ngModel]="address()"
                (ngModelChange)="addressDraft.set($event ?? '')"
                helperText="Escribe al menos 10 caracteres."
                required
                [disabled]="busy()"
                #addressModel="ngModel"
                maxlength="1000"
                minlength="10"
                autocomplete="street-address"
                required
                [errorText]="textError(address(), 1000, 10) ?? ''"
                [class.ion-invalid]="!!textError(address(), 1000, 10)"
                [class.ion-touched]="addressModel.touched"
              />
            </div>
            @if (coordinates()) {
              <p role="status">Ubicación adjunta ✓</p>
              <ion-button type="button" fill="clear" [disabled]="busy()" (click)="coordinates.set(null)">
                Quitar ubicación
              </ion-button>
            } @else {
              <ion-button type="button" fill="outline" [disabled]="busy() || locating()" (click)="locate()">
                {{ locating() ? 'Buscando ubicación…' : 'Usar mi ubicación' }}
              </ion-button>
            }
            @if (locationError()) {
              <p role="alert">{{ locationError() }}</p>
            }
            <h2 class="nido-section-title">Datos de pago</h2>
            <app-payment-selector
              #payment
              [usd]="cart.total()"
              [disabled]="busy()"
              [requireRate]="true"
              [allowCash]="true"
            />
            @let paymentError = referenceError(reference, payment.referenceKind());
            @if (payment.referenceKind() !== 'efectivo') {
              <p>Registra la referencia de tu pago. Revisaremos el pedido antes de confirmar el pago.</p>
              <div class="form-group">
                <ion-input
                  mode="md"
                  fill="outline"
                  [label]="payment.referenceLabel()"
                  labelPlacement="stacked"
                  name="reference"
                  [value]="reference"
                  (ionInput)="updateReference($event, payment.referenceKind())"
                  (ionBlur)="referenceTouched = true"
                  [disabled]="busy()"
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
            }
            <div class="form-group">
              <ion-textarea
                mode="md"
                fill="outline"
                label="Notas (opcional)"
                labelPlacement="stacked"
                name="notes"
                [(ngModel)]="notes"
                [disabled]="busy()"
                #notesModel="ngModel"
                maxlength="2000"
                [errorText]="textError(notes, 2000) ?? ''"
                [class.ion-invalid]="!!textError(notes, 2000)"
                [class.ion-touched]="notesModel.touched"
              />
            </div>
            <ion-button
              type="submit"
              expand="block"
              [disabled]="
                busy() ||
                locating() ||
                !payment.payableKind() ||
                paymentError ||
                !validAddress() ||
                !validStock() ||
                textError(notes, 2000) ||
                !validQuantities()
              "
            >
              {{ busy() ? 'Registrando pedido…' : 'Confirmar pedido' }}
            </ion-button>
          </form>
        } @else {
          <div class="nido-card nido-empty">
            <ion-icon name="cart-outline" aria-hidden="true" />
            <p>Tu carrito está vacío.</p>
            <ion-button routerLink="/tienda">Ir a la tienda</ion-button>
          </div>
        }
      </main>
    </ion-content>
  `,
  styles: `
    .cart-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .cart-details {
      flex: 1;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .cart-details h2 {
      margin: 0 0 4px;
      font-size: 1rem;
    }
    .cart-details app-price {
      vertical-align: top;
    }
    ion-thumbnail img {
      aspect-ratio: 1;
      object-fit: cover;
      object-position: center;
    }
    ion-thumbnail {
      flex-shrink: 0;
      --border-radius: 8px;
    }
    ion-button[fill='clear'] {
      flex-shrink: 0;
    }
    .total {
      justify-content: space-between;
    }
  `,
})
export class CartPage {
  readonly textError = textError;

  readonly referenceError = referenceError;

  readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly catalog = inject(CatalogService);
  private readonly orders = inject(OrdersService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly payment = viewChild(PaymentSelectorComponent);

  readonly busy = signal(false);
  readonly addressDraft = signal<string | null>(null);
  readonly address = computed(() => this.addressDraft() ?? this.auth.profile()?.address ?? '');
  readonly validAddress = computed(() => !textError(this.address(), 1000, 10));
  readonly coordinates = signal<DeliveryCoordinates | null>(null);
  readonly locating = signal(false);
  readonly locationError = signal('');
  readonly stockReady = signal(false);
  readonly stockError = signal(false);
  private readonly birds = computed(() => this.cart.items().filter((item) => item.kind === 'bird'));
  readonly validStock = computed(
    () => !this.birds().length || (this.stockReady() && this.birds().every((item) => item.qty <= (item.stock ?? 0))),
  );
  reference = '';

  referenceTouched = false;

  updateReference(event: Event, kind: Parameters<typeof referenceError>[1]): void {
    const input = event.target as HTMLIonInputElement;
    const value = String(input.value ?? '');
    this.reference = normalizeReference(value, kind);
    if (this.reference !== value) input.value = this.reference;
  }

  notes = '';

  ionViewWillEnter(): void {
    this.payment()?.reload();
    void this.refreshStock();
  }

  async refreshStock(): Promise<void> {
    this.stockReady.set(false);
    this.stockError.set(false);
    const ids = this.birds().map((item) => item.id);
    try {
      if (ids.length) this.cart.updateBirdStocks(ids, await this.catalog.birdStocks(ids));
      this.stockReady.set(true);
    } catch {
      this.stockError.set(true);
    }
  }

  locate(): void {
    if (this.locating() || this.busy()) return;
    this.locationError.set('');
    if (!navigator.geolocation) {
      this.locationError.set('Tu navegador no permite obtener la ubicación.');
      return;
    }

    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        this.coordinates.set({ latitude, longitude });
        this.locating.set(false);
      },
      (error) => {
        this.locationError.set(
          error.code === error.PERMISSION_DENIED
            ? 'El permiso de ubicación está denegado. Puedes continuar con tu dirección escrita.'
            : 'No se pudo obtener tu ubicación. Intenta de nuevo o continúa con tu dirección escrita.',
        );
        this.locating.set(false);
      },
      { timeout: 10000 },
    );
  }

  validQuantities(): boolean {
    return this.cart.items().every((item) => !this.quantityError(item.qty));
  }

  quantityError(quantity: number): string | null {
    return numberError(quantity, 1, MAX_INTEGER, 0);
  }

  async confirm(payment: PaymentSelectorComponent): Promise<void> {
    const items = this.cart.items();
    const kind = payment.payableKind();
    if (
      this.busy() ||
      !items.length ||
      !kind ||
      referenceError(this.reference, kind) ||
      this.locating() ||
      !this.validAddress() ||
      !this.validStock() ||
      textError(this.notes, 2000) ||
      !this.validQuantities()
    )
      return;

    this.busy.set(true);
    try {
      await this.orders.create(
        items,
        this.reference.trim(),
        kind,
        this.notes.trim(),
        this.address().trim(),
        this.coordinates(),
      );
    } catch (error) {
      const code = (error as { code?: string })?.code;
      let message = 'No se pudo registrar el pedido. Intenta de nuevo.';
      if (code === 'P0002') message = 'La tasa BCV no está disponible. Intenta más tarde.';
      if (code === '22023' || code === 'P0001') {
        message = (error as { message?: string }).message ?? message;
        void this.refreshStock();
      }
      if (code === '42501') message = 'Inicia sesión para confirmar el pedido.';
      await this.toast.show(message, 2500);
      return;
    } finally {
      this.busy.set(false);
    }

    this.cart.clear();
    this.reference = '';
    this.referenceTouched = false;
    this.notes = '';
    this.addressDraft.set(null);
    this.coordinates.set(null);
    this.locationError.set('');
    await this.toast.show('Pedido registrado. Tu pago queda pendiente de confirmación.', 2500);
    await this.router.navigate(['/pedidos']);
  }
}
