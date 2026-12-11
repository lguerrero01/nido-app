import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonInput, IonSelect, IonSelectOption, IonTextarea } from '@ionic/angular';

import { numberError, textError } from '../../core/validation';

import { emptyWeek, flockDeviations, hasLaying, layingPercent, MEASUREMENTS, NOTES_LIMIT } from './flock-data';
import type { FlockWeek, MeasurementKey } from './flock-data';
import { FLOCK_REFERENCE } from './flock-reference';
import type { FlockKind, FlockReference, IdealRange } from './flock-reference';
import { FlocksService } from './flocks.service';

@Component({
  selector: 'app-flock-week',
  imports: [DecimalPipe, FormsModule, IonButton, IonInput, IonSelect, IonSelectOption, IonTextarea],
  templateUrl: './flock-week.component.html',
  styles: `
    .week-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
      gap: 14px;
    }
    fieldset {
      border: 0;
      padding: 0;
      margin: 0;
      min-width: 0;
    }
    .measurement > p,
    .measurement > small {
      margin: 4px 0;
      overflow-wrap: anywhere;
    }
    .deviation {
      color: var(--ion-color-warning-contrast);
      background: var(--ion-color-warning);
      border-radius: 6px;
      padding: 2px 6px;
    }
    .notes {
      display: grid;
      gap: 10px;
      margin-top: 12px;
    }
  `,
})
export class FlockWeekComponent {
  private readonly service = inject(FlocksService);
  readonly flockId = input.required<string>();
  readonly kind = input.required<FlockKind>();
  readonly week = input.required<number>();
  readonly record = input<FlockWeek>();
  readonly editable = input(false);
  readonly liveBeforeWeek = input.required<number>();
  readonly maxMortality = input.required<number>();
  readonly saved = output<FlockWeek>();
  protected readonly busy = signal(false);
  protected readonly feedback = signal('');
  protected readonly notesLimit = NOTES_LIMIT;
  protected readonly reference = computed(() => FLOCK_REFERENCE[this.kind()][this.week() - 1]);
  protected readonly draft = linkedSignal(() => {
    const row = this.record();
    if (!row) return emptyWeek(this.week());

    // Copia los campos editables y omite las columnas generadas por la base de datos.
    const {
      week,
      feed_g,
      water_ml,
      temperature_c,
      humidity_pct,
      light_hours,
      weight_g,
      eggs_collected,
      laying_pct,
      mortality,
      vaccines,
      sick_notes,
      observations,
    } = row;
    return {
      week,
      feed_g,
      water_ml,
      temperature_c,
      humidity_pct,
      light_hours,
      weight_g,
      eggs_collected,
      laying_pct,
      mortality,
      vaccines,
      sick_notes,
      observations,
    };
  });
  protected readonly fields = computed(() =>
    MEASUREMENTS.filter(
      ({ key }) => (key !== 'eggs_collected' && key !== 'laying_pct') || hasLaying(this.kind(), this.week()),
    ),
  );
  protected readonly deviations = computed(() => flockDeviations(this.kind(), this.draft(), this.live()));
  protected readonly calculatedLaying = computed(() =>
    layingPercent({ ...this.draft(), laying_pct: null }, this.live()),
  );

  private live(): number {
    return this.liveBeforeWeek() - this.draft().mortality;
  }

  protected ideal(key: MeasurementKey, reference: FlockReference): IdealRange | undefined {
    return key === 'eggs_collected' || key === 'mortality' ? undefined : reference[key];
  }

  protected setValue(key: MeasurementKey, value: number | null): void {
    this.draft.update((row) => ({ ...row, [key]: key === 'mortality' ? (value ?? 0) : value }));
  }

  protected setVaccine(name: string, value: boolean | null): void {
    const vaccines = { ...this.draft().vaccines };
    if (value === null) delete vaccines[name];
    else vaccines[name] = value;
    this.draft.update((row) => ({ ...row, vaccines }));
  }

  protected async save(): Promise<void> {
    if (this.busy() || !this.editable()) return;
    const row = this.draft();
    for (const field of this.fields()) {
      const value = row[field.key];
      if (value === null) continue;
      const max = field.key === 'mortality' ? this.maxMortality() : field.max;
      const error = numberError(value, field.min, max, 'decimals' in field ? field.decimals : undefined);
      if (error) {
        this.feedback.set(field.label + '. ' + error);
        return;
      }
    }
    const error = textError(row.sick_notes, NOTES_LIMIT) ?? textError(row.observations, NOTES_LIMIT);
    if (error) {
      this.feedback.set(error);
      return;
    }
    this.busy.set(true);
    this.feedback.set('');
    try {
      const saved = await this.service.saveWeek(this.flockId(), {
        ...row,
        sick_notes: row.sick_notes?.trim() || null,
        observations: row.observations?.trim() || null,
      });
      this.saved.emit(saved);
      this.feedback.set('Semana guardada.');
    } catch {
      this.feedback.set('No se pudo guardar la semana. Actualiza el lote si cambió su estado o la mortalidad.');
    } finally {
      this.busy.set(false);
    }
  }
}
