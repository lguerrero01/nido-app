import { CurrencyPipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import type { WritableSignal } from '@angular/core';
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
} from '@ionic/angular';

import { ToolbarComponent } from '../../shared/toolbar.component';

type Mode = 'conversion' | 'galpon' | 'rentabilidad';
interface Field {
  label: string;
  value: WritableSignal<number>;
}

/** Densidades orientativas (aves/m²). Ajustar según clima y manejo. */
const DENSITIES = {
  engorde: { label: 'Pollo de engorde (clima cálido)', value: 9 },
  ponedoras_piso: { label: 'Ponedoras en piso', value: 6 },
  ponedoras_pastoreo: { label: 'Ponedoras en pastoreo (área techada)', value: 4 },
} as const;

/** Una calculadora con tres modos: conversión alimenticia, capacidad de galpón y rentabilidad. */
@Component({
  selector: 'app-tools',
  imports: [
    IonHeader,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonList,
    IonItem,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonCard,
    IonCardContent,
    FormsModule,
    NgTemplateOutlet,
    DecimalPipe,
    CurrencyPipe,
    ToolbarComponent,
  ],
  templateUrl: 'tools.page.html',
  styles: `
    .result {
      background: var(--nido-cream);
    }
    .big {
      font-size: 2rem;
      font-weight: 700;
      color: var(--nido-wine);
    }
  `,
})
export class ToolsPage {
  readonly mode = signal<Mode>('conversion');
  readonly densities = Object.entries(DENSITIES).map(([key, d]) => ({ key, ...d }));

  // Conversión alimenticia (FCR)
  readonly fcrFeedKg = signal(0);
  readonly fcrBirds = signal(0);
  readonly fcrAvgWeightKg = signal(0);
  readonly fcrFields: Field[] = [
    { label: 'Alimento consumido (kg)', value: this.fcrFeedKg },
    { label: 'Aves vivas', value: this.fcrBirds },
    { label: 'Peso promedio por ave (kg)', value: this.fcrAvgWeightKg },
  ];
  readonly fcr = computed(() => {
    const gained = this.fcrBirds() * this.fcrAvgWeightKg();
    return gained > 0 ? this.fcrFeedKg() / gained : null;
  });

  // Capacidad de galpón
  readonly length = signal(0);
  readonly width = signal(0);
  readonly galponFields: Field[] = [
    { label: 'Largo (m)', value: this.length },
    { label: 'Ancho (m)', value: this.width },
  ];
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
    { label: 'Aves iniciales', value: this.rBirds },
    { label: 'Costo por pollito (USD)', value: this.rChickCost },
    { label: 'Alimento total (kg)', value: this.rFeedKg },
    { label: 'Precio del alimento (USD/kg)', value: this.rFeedPrice },
    { label: 'Otros costos (USD)', value: this.rOtherCosts },
    { label: 'Mortalidad (%)', value: this.rMortality },
    { label: 'Peso de venta por ave (kg)', value: this.rWeightKg },
    { label: 'Precio de venta (USD/kg)', value: this.rSalePriceKg },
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
