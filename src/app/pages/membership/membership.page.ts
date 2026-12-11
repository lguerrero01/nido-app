import { DatePipe } from '@angular/common';
import { Component, computed, inject, resource, signal, viewChild } from '@angular/core';
import { AlertController, IonButton, IonContent, IonHeader, IonInput, IonText } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import type { MembershipPlan } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { referenceError, normalizeReference } from '../../core/validation';
import { PaymentSelectorComponent } from '../../shared/payment-selector.component';
import { PriceComponent } from '../../shared/price.component';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-membership',
  imports: [
    DatePipe,
    SkeletonComponent,
    IonHeader,
    IonContent,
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
        @if (membership.hasValue()) {
          @let data = membership.value();
          @let pending = data.payment?.status === 'pending' ? data.payment : null;
          @let cancellation = data.paid?.cancel_at_period_end;
          @let queued = data.current && data.paid?.id !== data.current.id ? data.paid : null;
          @if (summary(); as state) {
            <section class="nido-inset" aria-labelledby="membership-status">
              <h2
                id="membership-status"
                class="nido-badge nido-status"
                [class.active]="state.active"
                [class.trial]="state.trial"
              >
                {{ state.label }}
                @if (state.endsAt) {
                  · {{ state.endsAt | date: 'dd/MM/yyyy' }} · {{ state.days }}
                  {{ state.days === 1 ? 'día restante' : 'días restantes' }}
                }
              </h2>
              @if (state.plan) {
                <p>Plan {{ state.plan }}</p>
              }
              @if (data.current && cancellation) {
                <p>Se cancela el {{ data.paid?.ends_at | date: 'dd/MM/yyyy' }}</p>
              }
              @if (queued) {
                <p>
                  Próximo período del plan {{ queued.plan.name }} desde el
                  {{ queued.starts_at | date: 'dd/MM/yyyy' }} hasta el {{ queued.ends_at | date: 'dd/MM/yyyy' }}.
                </p>
              }
              @if (pending) {
                <p>Estamos revisando el pago del plan {{ pending.plan.name }}.</p>
                <ion-button fill="outline" [disabled]="busy()" (click)="refresh()">Actualizar estado</ion-button>
              } @else if (!data.paid && data.payment?.status === 'cancelled') {
                <p>El pago anterior fue rechazado. Puedes enviar una nueva referencia.</p>
              }
              @if (data.current) {
                <ion-button fill="outline" [disabled]="busy()" (click)="setCancellation(!cancellation)">
                  {{ cancellation ? 'Deshacer cancelación' : 'Cancelar renovación' }}
                </ion-button>
              }
            </section>
          }
          @if (!pending && !queued && !(data.current && cancellation)) {
            <h2>{{ data.current ? 'Adelantar el próximo pago' : 'Registro de membresía' }}</h2>
            <p>
              {{
                data.current
                  ? 'El próximo período comenzará cuando venza el actual, una vez que confirmemos el pago.'
                  : 'Elige un plan y envía tu referencia de pago para activar la membresía.'
              }}
            </p>
            @if (plans.isLoading()) {
              <app-skeleton variant="grid" [count]="2" class="plans-loading" label="Cargando planes" />
            } @else if (plans.error()) {
              <p role="alert">No se pudieron cargar los planes.</p>
            } @else if (plans.hasValue()) {
              <div class="nido-grid">
                @for (p of plans.value(); track p.id) {
                  @let chosen = selected()?.id === p.id;
                  <div class="nido-inset plan" [class.selected]="chosen">
                    <h3>{{ p.name }}</h3>
                    <p><app-price [usd]="p.price_usd" /> / {{ p.code === 'anual' ? 'año' : 'mes' }}</p>
                    <ion-button
                      [fill]="chosen ? 'solid' : 'outline'"
                      [attr.aria-pressed]="chosen"
                      [attr.aria-label]="chosen ? 'Seleccionado: ' + p.name : 'Elegir plan ' + p.name"
                      [disabled]="busy() || membership.isLoading()"
                      (click)="selectPlan(p)"
                      >{{ chosen ? 'Seleccionado' : 'Elegir' }}</ion-button
                    >
                  </div>
                }
              </div>
            }

            @if (selected(); as plan) {
              <app-payment-selector #payment [usd]="plan.price_usd" [disabled]="busy() || membership.isLoading()" />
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
                  [disabled]="busy() || membership.isLoading()"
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
                [disabled]="busy() || membership.isLoading() || !payment.payableKind() || paymentError"
                (click)="request(plan, payment)"
                >{{ busy() ? 'Enviando…' : 'Enviar pago del plan ' + plan.name }}</ion-button
              >
            }
          }
        } @else if (membership.isLoading()) {
          <app-skeleton variant="card" label="Cargando estado de la membresía" />
        } @else if (membership.error()) {
          <p role="alert">No se pudo cargar el estado de tu membresía.</p>
          <ion-button fill="outline" (click)="refresh()">Reintentar</ion-button>
        }
        @if (error()) {
          <ion-text color="danger"
            ><p role="alert">{{ error() }}</p></ion-text
          >
        }
      </div>
    </ion-content>
  `,
  styles: `
    #membership-status {
      margin: 0;
    }
    .plans-loading {
      --nido-skeleton-grid: repeat(auto-fill, minmax(160px, 1fr));
      --nido-skeleton-height: 108px;
      --nido-skeleton-gap: 12px;
    }
    .plan {
      border: 2px solid var(--nido-border);
    }
    .plan h3 {
      margin: 0;
    }
    .plan.selected {
      border-color: var(--nido-wine);
    }
  `,
})
export class MembershipPage {
  readonly referenceError = referenceError;

  private readonly auth = inject(AuthService);
  private readonly catalog = inject(CatalogService);
  private readonly alert = inject(AlertController);
  private readonly toast = inject(ToastService);
  private readonly payment = viewChild(PaymentSelectorComponent);
  readonly membership = resource({
    params: () => this.auth.session()?.user.id,
    loader: ({ params, abortSignal }) => this.catalog.membership(params, abortSignal),
  });
  readonly summary = computed(() => {
    if (!this.membership.hasValue()) return;
    const { current, paid, payment } = this.membership.value();
    const trial = current || !this.auth.trialLabel() ? null : this.auth.profile()?.trial_ends_at;
    const period = current ?? (payment?.status === 'pending' ? payment : (paid ?? payment));
    const endsAt = trial ?? period?.ends_at;
    const days = endsAt ? Math.max(0, Math.ceil((Date.parse(endsAt) - Date.now()) / 86_400_000)) : 0;
    const label = current
      ? 'Activa'
      : trial
        ? 'Prueba gratis'
        : period?.status === 'pending'
          ? 'Pendiente de pago'
          : period?.status === 'cancelled' || period?.cancel_at_period_end
            ? 'Cancelada'
            : period
              ? 'Vencida'
              : 'Sin membresía';
    return { active: !!current, trial: !!trial, label, plan: trial ? 'de prueba' : period?.plan.name, endsAt, days };
  });

  readonly plans = resource({ loader: () => this.catalog.plans() });
  readonly selected = signal<MembershipPlan | null>(null);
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
    this.refresh();
  }

  refresh(): void {
    this.membership.reload();
    void this.auth.refreshAccess();
  }

  selectPlan(plan: MembershipPlan): void {
    if (!this.busy() && !this.membership.isLoading()) this.selected.set(plan);
  }

  async request(plan: MembershipPlan, payment: PaymentSelectorComponent): Promise<void> {
    const kind = payment.payableKind();
    if (this.busy() || this.membership.isLoading() || !kind || referenceError(this.reference, kind)) return;

    this.error.set('');
    this.busy.set(true);
    try {
      await this.catalog.requestSubscription(plan.id, this.reference.trim(), kind);
      this.selected.set(null);
      this.reference = '';
      this.referenceTouched = false;
      this.refresh();
      void this.toast.show('Recibimos tu referencia de pago.');
    } catch (error) {
      if ((error as { code?: string })?.code === 'P0001') {
        this.error.set('El estado de tu membresía cambió. Revisa los datos antes de enviar otro pago.');
        this.refresh();
      } else {
        this.error.set('No se pudo registrar el pago. Intenta de nuevo.');
      }
    } finally {
      this.busy.set(false);
    }
  }

  async setCancellation(cancel: boolean): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      if (cancel) {
        const confirm = await this.alert.create({
          header: 'Cancelar renovación',
          message:
            'Conservarás el acceso hasta el final de los períodos que hayas pagado. Puedes deshacer la cancelación mientras la membresía siga activa.',
          buttons: [
            { text: 'Volver', role: 'cancel' },
            { text: 'Confirmar cancelación', role: 'confirm' },
          ],
        });
        await confirm.present();
        if ((await confirm.onDidDismiss()).role !== 'confirm') return;
      }
      await this.catalog.setSubscriptionCancellation(cancel);
      this.refresh();
    } catch {
      this.error.set('No se pudo guardar el cambio de renovación. Intenta de nuevo.');
      this.refresh();
    } finally {
      this.busy.set(false);
    }
  }
}
