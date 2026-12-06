import { Component, inject, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonToggle,
} from '@ionic/angular';

import {
  PAYMENT_FIELDS,
  PAYMENT_FIELDS_BY_KIND,
  PAYMENT_LABELS,
  PaymentMethodsService,
} from '../../core/payment-methods.service';
import type { PaymentKind, PaymentMethod, PaymentMethodInput } from '../../core/payment-methods.service';
import { normalizeVenezuelanPhone, PHONE_ERROR } from '../../core/phone';
import { ToastService } from '../../core/toast.service';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-admin-payment-methods',
  imports: [
    SkeletonComponent,
    FormsModule,
    IonHeader,
    IonContent,
    IonButton,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonToggle,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Métodos de pago" back="/admin" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow">
        <form class="nido-card" (ngSubmit)="save()">
          <h2 class="nido-section-title">{{ editingId ? 'Editar método' : 'Nuevo método' }}</h2>
          <ion-item>
            <ion-select
              label="Tipo"
              labelPlacement="stacked"
              name="kind"
              [ngModel]="form.kind"
              (ngModelChange)="changeKind($event)"
              [disabled]="saving()"
            >
              @for (kind of kinds; track kind) {
                <ion-select-option [value]="kind">{{ labels[kind] }}</ion-select-option>
              }
            </ion-select>
          </ion-item>
          <ion-item>
            <ion-input
              label="Etiqueta para el cliente"
              labelPlacement="stacked"
              name="label"
              [(ngModel)]="form.label"
              [disabled]="saving()"
              required
            />
          </ion-item>
          @if (form.kind === 'binance') {
            <p>Moneda: USDT. Indica un Binance Pay ID, un correo o una dirección con su red.</p>
          } @else if (form.active) {
            <p>
              Para activarlo, completa el banco, la cédula o RIF y
              {{ form.kind === 'pago_movil' ? 'el teléfono' : 'el número de cuenta' }}.
            </p>
          }
          @for (field of fieldsByKind[form.kind]; track field) {
            <ion-item>
              <ion-input
                [label]="fields[field]"
                labelPlacement="stacked"
                [name]="field"
                [type]="field === 'phone' ? 'tel' : 'text'"
                [attr.aria-invalid]="field === 'phone' && phoneInvalid() ? true : null"
                [attr.aria-describedby]="field === 'phone' ? 'payment-phone-error' : null"
                [(ngModel)]="form.details[field]"
                [disabled]="saving()"
              />
            </ion-item>
            @if (field === 'phone' && phoneInvalid()) {
              <p id="payment-phone-error" class="danger" role="alert">{{ phoneError }}</p>
            }
          }
          <ion-item>
            <ion-textarea
              label="Instrucciones (opcional)"
              labelPlacement="stacked"
              name="instructions"
              [(ngModel)]="form.instructions"
              [disabled]="saving()"
            />
          </ion-item>
          <ion-item>
            <ion-input
              label="Orden (menor primero)"
              labelPlacement="stacked"
              name="sort"
              type="number"
              step="1"
              [(ngModel)]="form.sort"
              [disabled]="saving()"
            />
          </ion-item>
          <ion-item>
            <ion-toggle name="active" [(ngModel)]="form.active" [disabled]="saving()">Activo</ion-toggle>
          </ion-item>
          <div class="nido-actions ion-margin-top">
            <ion-button type="submit" [disabled]="saving() || !valid()">
              {{ saving() ? 'Guardando…' : 'Guardar método' }}
            </ion-button>
            @if (editingId) {
              <ion-button type="button" fill="outline" [disabled]="saving()" (click)="edit()">Cancelar</ion-button>
            }
          </div>
        </form>

        @if (methods.isLoading()) {
          <app-skeleton variant="row" [count]="3" style="--nido-skeleton-height: 66px" />
        } @else if (methods.hasValue()) {
          <ion-list>
            @for (method of methods.value(); track method.id) {
              <ion-item animate.enter="nido-enter">
                <ion-label class="ion-text-wrap">
                  <h2>{{ method.label }}</h2>
                  <p>
                    {{ labels[method.kind] }} · {{ method.active ? 'Activo' : 'Inactivo' }} · Orden {{ method.sort }}
                  </p>
                </ion-label>
                <ion-button
                  slot="end"
                  fill="outline"
                  [disabled]="saving()"
                  (click)="edit(method)"
                  [attr.aria-label]="'Editar ' + method.label"
                  >Editar</ion-button
                >
              </ion-item>
            } @empty {
              <p class="nido-empty">Todavía no hay métodos de pago configurados.</p>
            }
          </ion-list>
        } @else {
          <p role="status">No se pudieron cargar los métodos de pago.</p>
          <ion-button fill="outline" (click)="methods.reload()">Reintentar</ion-button>
        }
      </main>
    </ion-content>
  `,
})
export class AdminPaymentMethodsPage {
  private readonly service = inject(PaymentMethodsService);
  private readonly toast = inject(ToastService);

  protected readonly kinds = Object.keys(PAYMENT_LABELS) as PaymentKind[];
  protected readonly labels = PAYMENT_LABELS;
  protected readonly fields = PAYMENT_FIELDS;
  protected readonly fieldsByKind = PAYMENT_FIELDS_BY_KIND;
  protected readonly saving = signal(false);
  protected readonly methods = resource({ loader: () => this.service.list(false) });

  protected editingId: string | undefined;
  protected form: PaymentMethodInput = this.newMethod();

  protected edit(method?: PaymentMethod): void {
    if (!method) {
      this.editingId = undefined;
      this.form = this.newMethod();
      return;
    }

    const { id, details, ...form } = method;
    this.editingId = id;
    this.form = { ...form, details: { ...details } };
  }

  protected changeKind(kind: PaymentKind): void {
    if (this.form.label === this.labels[this.form.kind]) this.form.label = this.labels[kind];
    this.form.kind = kind;
  }

  protected readonly phoneError = PHONE_ERROR;

  protected phoneInvalid(): boolean {
    const { kind, details, active } = this.form;
    const phone = details.phone?.trim() ?? '';
    return kind === 'pago_movil' && (active || !!phone) && !normalizeVenezuelanPhone(phone);
  }

  protected valid(): boolean {
    const { kind, label, details, sort, active } = this.form;
    if (!label?.trim() || !Number.isInteger(sort) || sort < -2147483648 || sort > 2147483647) return false;
    if (this.phoneInvalid()) return false;
    if (!active) return true;
    if (kind === 'binance') {
      const address = details.address?.trim();
      const network = details.network?.trim();
      return !!address === !!network && !!(details.pay_id?.trim() || details.email?.trim() || address);
    }
    return !!(
      details.bank?.trim() &&
      details.document?.trim() &&
      (kind === 'pago_movil' ? details.phone?.trim() : details.account?.trim())
    );
  }

  protected async save(): Promise<void> {
    if (this.saving() || !this.valid()) return;
    this.saving.set(true);
    try {
      const details: PaymentMethodInput['details'] = {};
      for (const field of this.fieldsByKind[this.form.kind]) {
        const raw = this.form.details[field]?.trim() ?? '';
        const value = field === 'phone' ? normalizeVenezuelanPhone(raw) : raw;
        if (value) details[field] = value;
      }
      await this.service.save(
        {
          ...this.form,
          label: this.form.label.trim(),
          details,
          instructions: this.form.instructions?.trim() || null,
        },
        this.editingId,
      );
      this.edit();
      this.methods.reload();
      await this.toast.show('Método de pago guardado.', 2000);
    } catch {
      await this.toast.show('No se pudo guardar el método de pago. Intenta de nuevo.', 2500);
    } finally {
      this.saving.set(false);
    }
  }

  private newMethod(): PaymentMethodInput {
    return {
      kind: 'pago_movil',
      label: PAYMENT_LABELS.pago_movil,
      details: {},
      instructions: null,
      active: true,
      sort: 0,
    };
  }
}
