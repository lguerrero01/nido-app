import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import type { WritableSignal } from '@angular/core';
import { Component, computed, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonInput,
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
} from '@ionic/angular';

import { CurrencyService } from '../../core/currency.service';
import { numberError } from '../../core/validation';
import { ToolbarComponent } from '../../shared/toolbar.component';

import { FlockListComponent } from './flock-list.component';

type Mode = 'conversion' | 'galpon' | 'rentabilidad' | 'lotes';
interface Field {
  label: string;
  value: WritableSignal<number>;
  max?: number;
  decimals?: number;
  unit?: string;
  placeholder?: string;
}

/** Densidades orientativas (aves/m²). Ajustar según clima y manejo. */
const DENSITIES = {
  engorde: { label: 'Pollo de engorde (clima cálido)', value: 9 },
  ponedoras_piso: { label: 'Ponedoras en piso', value: 6 },
  ponedoras_pastoreo: { label: 'Ponedoras en pastoreo (área techada)', value: 4 },
} as const;

/** Calculadora de capacidad de galpón. */
@Component({
  selector: 'app-tools',
  imports: [
    IonHeader,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonCard,
    IonCardContent,
    FormsModule,
    NgTemplateOutlet,
    DecimalPipe,
    ToolbarComponent,
    FlockListComponent,
  ],
  templateUrl: 'tools.page.html',
  styles: `
    .tool-title {
      --nido-enter-delay: 0ms;
      margin: 0 0 12px;
      color: var(--nido-wine);
      font-size: 1.05rem;
      font-weight: 800;
      line-height: 1.25;
      white-space: normal;
      overflow-wrap: anywhere;
    }

    .big {
      font-size: 2rem;
      font-weight: 700;
      color: var(--nido-wine);
    }
  `,
})
export class ToolsPage {
  readonly maxValue = 1_000_000_000;

  fieldError(field: Field): string | null {
    if (field.unit && this.fieldValue(field) === null) return null;
    return numberError(field.value(), 0, field.max ?? this.maxValue, field.decimals);
  }

  validFields(fields: Field[]): boolean {
    return fields.every((field) => this.fieldValue(field) !== null && !this.fieldError(field));
  }

  setValue(field: Field, value: number | string | null): void {
    field.value.set(value === null || value === '' ? NaN : Number(value));
  }

  fieldValue(field: Field): number | null {
    const value = field.value();
    return Number.isFinite(value) ? value : null;
  }

  readonly exchange = inject(CurrencyService);
  private readonly route = inject(ActivatedRoute);
  // El ActivatedRoute de Ionic no emite de forma síncrona: requireSync rompe la página (NG0601).
  private readonly query = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  private readonly flocks = viewChild(FlockListComponent);
  readonly modes: readonly { value: Mode; title: string }[] = [
    { value: 'galpon', title: 'Capacidad de galpón' },
    // Conversión y rentabilidad están deshabilitadas temporalmente.
    // { value: 'conversion', title: 'Conversión alimenticia' },
    // { value: 'rentabilidad', title: 'Rentabilidad' },
    { value: 'lotes', title: 'Registro de lotes' },
  ];
  readonly mode = linkedSignal<Mode>(() => (this.query().get('modo') === 'lotes' ? 'lotes' : 'galpon'));

  ionViewWillEnter(): void {
    this.flocks()?.refresh();
  }
  readonly activeTitle = computed(() => {
    const mode = this.mode();
    return this.modes.find((option) => option.value === mode)?.title ?? '';
  });
  readonly densities = Object.entries(DENSITIES).map(([key, d]) => ({ key, ...d }));

  // Conversión alimenticia (FCR)
  readonly fcrFeedKg = signal(0);
  readonly fcrBirds = signal(0);
  readonly fcrAvgWeightKg = signal(0);
  readonly fcrFields: Field[] = [
    { label: 'Alimento consumido (kg)', value: this.fcrFeedKg },
    { label: 'Aves vivas', value: this.fcrBirds, decimals: 0 },
    { label: 'Peso promedio por ave (kg)', value: this.fcrAvgWeightKg },
  ];
  readonly fcr = computed(() => {
    const gained = this.fcrBirds() * this.fcrAvgWeightKg();
    return gained > 0 ? this.fcrFeedKg() / gained : null;
  });

  // Capacidad de galpón
  readonly length = signal(NaN);
  readonly width = signal(NaN);
  readonly galponFields: Field[] = [
    { label: 'Largo (m)', value: this.length, unit: 'm', placeholder: 'Ej. 20' },
    { label: 'Ancho (m)', value: this.width, unit: 'm', placeholder: 'Ej. 8' },
  ];
  readonly galponComplete = computed(() => this.galponFields.every((field) => this.fieldValue(field) !== null));
  readonly densityKey = signal<keyof typeof DENSITIES>('engorde');
  readonly area = computed(() => this.length() * this.width());
  readonly capacity = computed(() => Math.floor(this.area() * DENSITIES[this.densityKey()].value));

  // Rentabilidad (lote de engorde)
  readonly rBirds = signal(0);
  readonly rChickCost = signal(0);
  readonly rFeedKg = signal(0);
  readonly rFeedPrice = signal(0);
  readonly rOtherCosts = signal(0);
  readonly rMortality = signal(5);
  readonly rWeightKg = signal(0);
  readonly rSalePriceKg = signal(0);
  readonly rFields: Field[] = [
    { label: 'Aves iniciales', value: this.rBirds, decimals: 0 },
    { label: 'Costo por pollito (USD)', value: this.rChickCost, decimals: 2 },
    { label: 'Alimento total (kg)', value: this.rFeedKg },
    { label: 'Precio del alimento (USD/kg)', value: this.rFeedPrice, decimals: 2 },
    { label: 'Otros costos (USD)', value: this.rOtherCosts, decimals: 2 },
    { label: 'Mortalidad (%)', value: this.rMortality, max: 100, decimals: 2 },
    { label: 'Peso de venta por ave (kg)', value: this.rWeightKg },
    { label: 'Precio de venta (USD/kg)', value: this.rSalePriceKg, decimals: 2 },
  ];
  readonly rCost = computed(
    () => this.rBirds() * this.rChickCost() + this.rFeedKg() * this.rFeedPrice() + this.rOtherCosts(),
  );
  readonly rIncome = computed(
    () => this.rBirds() * (1 - this.rMortality() / 100) * this.rWeightKg() * this.rSalePriceKg(),
  );
  readonly rProfit = computed(() => this.rIncome() - this.rCost());
  readonly rMargin = computed(() => (this.rIncome() > 0 ? (this.rProfit() / this.rIncome()) * 100 : null));
}
