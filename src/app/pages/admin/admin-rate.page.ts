import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonText,
} from '@ionic/angular';

import { AdminService } from '../../core/admin.service';
import type { ExchangeRate } from '../../core/models';
import { ToolbarComponent } from '../../shared/toolbar.component';

/** Fecha local en formato YYYY-MM-DD (toISOString daría la fecha UTC). */
const today = () => new Date().toLocaleDateString('en-CA');

/** Tasa USD → Bs. del día que muestra la tienda. */
@Component({
  selector: 'app-admin-rate',
  imports: [
    IonHeader,
    IonContent,
    IonList,
    IonListHeader,
    IonItem,
    IonInput,
    IonLabel,
    IonButton,
    IonText,
    FormsModule,
    DatePipe,
    DecimalPipe,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Tasa del día" back="/admin" /></ion-header>
    <ion-content class="ion-padding">
      <div class="max-w narrow">
        <ion-item>
          <ion-input label="Fecha" labelPlacement="stacked" type="date" [(ngModel)]="form.rate_date" />
        </ion-item>
        <ion-item>
          <ion-input
            label="Bs. por 1 USD"
            labelPlacement="stacked"
            type="number"
            inputmode="decimal"
            min="0"
            [(ngModel)]="form.usd_to_ves"
          />
        </ion-item>
        <ion-item>
          <ion-input label="Fuente" labelPlacement="stacked" [(ngModel)]="form.source" placeholder="BCV" />
        </ion-item>
        @if (message(); as m) {
          <ion-text [color]="m.ok ? 'success' : 'danger'" role="status"
            ><p>{{ m.text }}</p></ion-text
          >
        }
        <ion-button
          expand="block"
          class="ion-margin-top"
          [disabled]="!form.rate_date || !(form.usd_to_ves > 0) || !form.source.trim() || saving()"
          (click)="save()"
          >{{ saving() ? 'Guardando…' : 'Guardar tasa' }}</ion-button
        >

        <ion-list>
          <ion-list-header>Últimas tasas</ion-list-header>
          @for (r of rates(); track r.id) {
            <ion-item>
              <ion-label>{{ r.rate_date | date: 'mediumDate' : 'UTC' }}</ion-label>
              <ion-label slot="end">Bs. {{ r.usd_to_ves | number: '1.2-2' }} · {{ r.source }}</ion-label>
            </ion-item>
          } @empty {
            <p class="nido-empty">
              Todavía no hay tasas cargadas. La tienda muestra solo precios en USD hasta que cargues una.
            </p>
          }
        </ion-list>
      </div>
    </ion-content>
  `,
})
export class AdminRatePage {
  private readonly admin = inject(AdminService);

  readonly rates = signal<ExchangeRate[]>([]);
  readonly saving = signal(false);
  readonly message = signal<{ ok: boolean; text: string } | null>(null);
  form = { rate_date: today(), usd_to_ves: 0, source: 'BCV' };

  constructor() {
    this.load();
  }

  private async load(): Promise<void> {
    this.rates.set(await this.admin.rates());
  }

  async save(): Promise<void> {
    this.saving.set(true);
    this.message.set(null);
    try {
      await this.admin.saveRate({
        ...this.form,
        usd_to_ves: Number(this.form.usd_to_ves),
        source: this.form.source.trim(),
      });
      this.message.set({ ok: true, text: 'Tasa guardada.' });
      await this.load();
    } catch {
      this.message.set({ ok: false, text: 'No se pudo guardar la tasa. Intenta de nuevo.' });
    } finally {
      this.saving.set(false);
    }
  }
}
