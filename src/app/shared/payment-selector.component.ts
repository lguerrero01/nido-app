import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonSelect, IonSelectOption } from '@ionic/angular';

import { CatalogService } from '../core/catalog.service';
import { CurrencyService } from '../core/currency.service';
import { PAYMENT_FIELDS, PAYMENT_FIELDS_BY_KIND, PaymentMethodsService } from '../core/payment-methods.service';
import { ToastService } from '../core/toast.service';

import { SkeletonComponent } from './skeleton.component';

@Component({
  selector: 'app-payment-selector',
  imports: [SkeletonComponent, DecimalPipe, FormsModule, IonButton, IonSelect, IonSelectOption],
  template: `
    @if (methods.isLoading()) {
      <app-skeleton class="form-group" variant="form" label="Cargando métodos de pago" />
    } @else if (!methods.hasValue()) {
      <p role="status">No se pudieron cargar los métodos de pago.</p>
      <ion-button type="button" fill="outline" (click)="reload()">Reintentar</ion-button>
    } @else if (!methods.value().length) {
      <p class="nido-empty" role="status">No hay métodos de pago activos en este momento.</p>
    } @else {
      <div class="form-group" animate.enter="nido-enter">
        <ion-select
          cancelText="Cancelar"
          okText="Aceptar"
          mode="md"
          fill="outline"
          label="Método de pago"
          labelPlacement="stacked"
          placeholder="Elige un método"
          [ngModel]="selected()?.id"
          (ngModelChange)="selectedId.set($event)"
          [ngModelOptions]="{ standalone: true }"
          [disabled]="disabled()"
        >
          @for (method of methods.value(); track method.id) {
            <ion-select-option [value]="method.id">{{ method.label }}</ion-select-option>
          }
        </ion-select>
      </div>
      @if (selected(); as method) {
        <section animate.enter="nido-enter" class="nido-inset" aria-label="Detalles del pago">
          @if (method.kind === 'binance') {
            <p><strong>Monto a pagar:</strong> {{ usd() | number: '1.2-2' }} USDT</p>
          } @else if (rate(); as bcv) {
            <p><strong>Monto a pagar:</strong> {{ currency.formatBs(usd() * bcv) }} (tasa BCV)</p>
          }
          @if (!rate() && (requireRate() || method.kind !== 'binance')) {
            @if (exchangeRate.isLoading()) {
              <app-skeleton label="Consultando la tasa BCV" style="margin-block: 16px" />
            } @else {
              <p role="status">Se necesita una tasa BCV vigente para confirmar el pago.</p>
              <ion-button type="button" fill="outline" (click)="exchangeRate.reload()">Reintentar</ion-button>
            }
          }
          @if (method.kind === 'efectivo') {
            <p>Pagarás en efectivo. Cuando hagas el pago, márcalo como pagado en Mis pedidos.</p>
          } @else {
            <dl>
              @for (field of fieldsByKind[method.kind]; track field) {
                @if (method.details[field]; as value) {
                  <dt>{{ fields[field] }}</dt>
                  <dd>
                    {{ value }}
                    <ion-button
                      type="button"
                      fill="clear"
                      size="small"
                      [attr.aria-label]="'Copiar ' + fields[field]"
                      (click)="copy(value)"
                      >Copiar</ion-button
                    >
                  </dd>
                }
              }
            </dl>
          }
          @if (method.instructions) {
            <p class="instructions">{{ method.instructions }}</p>
          }
        </section>
      }
    }
  `,
  styles: `
    dt {
      font-weight: 700;
    }
    dd {
      margin: 0 0 4px;
      overflow-wrap: anywhere;
    }
    .instructions {
      white-space: pre-line;
      overflow-wrap: anywhere;
    }
  `,
})
export class PaymentSelectorComponent {
  private readonly service = inject(PaymentMethodsService);
  private readonly catalog = inject(CatalogService);
  private readonly toast = inject(ToastService);
  protected readonly currency = inject(CurrencyService);

  readonly usd = input.required<number>();
  readonly disabled = input(false);
  readonly requireRate = input(false);
  readonly allowCash = input(false);
  protected readonly methods = resource({
    params: this.allowCash,
    loader: async ({ params }) => {
      const methods = await this.service.list();
      return params ? methods : methods.filter(({ kind }) => kind !== 'efectivo');
    },
  });
  protected readonly exchangeRate = resource({ loader: () => this.catalog.todayRate() });
  protected readonly selectedId = signal('');
  protected readonly fields = PAYMENT_FIELDS;
  protected readonly fieldsByKind = PAYMENT_FIELDS_BY_KIND;
  protected readonly rate = computed(() => {
    if (this.exchangeRate.isLoading() || !this.exchangeRate.hasValue()) return null;
    return this.exchangeRate.value()?.usd_to_ves ?? null;
  });

  protected readonly selected = computed(() => {
    if (this.methods.isLoading() || !this.methods.hasValue()) return undefined;
    return this.methods.value().find((method) => method.id === this.selectedId());
  });

  readonly referenceLabel = computed(() =>
    this.selected()?.kind === 'binance' ? 'ID de orden o transacción' : 'Referencia de pago',
  );
  readonly referenceKind = computed(() => this.selected()?.kind);

  readonly payableKind = computed(() => {
    const method = this.selected();
    if (method && (this.rate() !== null || (method.kind === 'binance' && !this.requireRate()))) return method.kind;
    return undefined;
  });

  reload(): void {
    this.methods.reload();
    this.exchangeRate.reload();
  }

  protected async copy(value: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      await this.toast.show('No se pudo copiar. Puedes seleccionar el dato y copiarlo manualmente.', 2500);
      return;
    }
    await this.toast.show('Dato copiado.', 1500);
  }
}
