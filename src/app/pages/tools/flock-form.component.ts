import { Component, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonInput, IonSelect, IonSelectOption } from '@ionic/angular';

import { dateError, MAX_INTEGER, numberError, textError } from '../../core/validation';

import { DEFAULT_END_WEEK, FLOCK_KINDS, flockDate, MAX_END_WEEK } from './flock-data';
import type { Flock, FlockFields } from './flock-data';
import type { FlockKind } from './flock-reference';
import { FlocksService } from './flocks.service';

@Component({
  selector: 'app-flock-form',
  imports: [FormsModule, IonButton, IonInput, IonSelect, IonSelectOption],
  template: `
    @let value = form();
    <form (ngSubmit)="save()">
      <fieldset [disabled]="busy()" class="flock-fields">
        <ion-select
          cancelText="Cancelar"
          okText="Aceptar"
          label="Tipo de lote"
          labelPlacement="stacked"
          fill="outline"
          name="kind"
          [disabled]="hasWeeks()"
          [ngModel]="value.kind"
          (ngModelChange)="changeKind($event)"
        >
          <ion-select-option value="layers">Ponedoras</ion-select-option>
          <ion-select-option value="broilers">Pollos de engorde</ion-select-option>
        </ion-select>
        <ion-input
          label="Nombre"
          labelPlacement="stacked"
          fill="outline"
          name="name"
          maxlength="100"
          [(ngModel)]="value.name"
        />
        <ion-input
          label="Fecha de llegada"
          labelPlacement="stacked"
          fill="outline"
          name="arrivalDate"
          type="date"
          [(ngModel)]="value.arrival_date"
        />
        @if (value.kind === 'broilers') {
          <ion-select
            cancelText="Cancelar"
            okText="Aceptar"
            label="Unidad de edad"
            labelPlacement="stacked"
            fill="outline"
            name="ageUnit"
            [ngModel]="value.inDays"
            (ngModelChange)="changeAgeUnit($event)"
          >
            <ion-select-option [value]="true">Días</ion-select-option>
            <ion-select-option [value]="false">Semanas</ion-select-option>
          </ion-select>
        }
        <ion-input
          [label]="value.inDays ? 'Edad al llegar (días)' : 'Edad al llegar (semanas)'"
          labelPlacement="stacked"
          fill="outline"
          name="arrivalAge"
          type="number"
          inputmode="numeric"
          min="1"
          step="1"
          [(ngModel)]="value.age"
        />
        @if (value.inDays) {
          <p class="age-note">La edad en días se redondea hacia arriba a la semana correspondiente.</p>
        }
        <ion-select
          cancelText="Cancelar"
          okText="Aceptar"
          label="Estado de llegada"
          labelPlacement="stacked"
          fill="outline"
          name="condition"
          [(ngModel)]="value.condition"
        >
          @for (option of conditions(value.kind); track option) {
            <ion-select-option [value]="option">{{ option }}</ion-select-option>
          }
          <ion-select-option value="Otro">Otro</ion-select-option>
        </ion-select>
        @if (value.condition === 'Otro') {
          <ion-input
            label="Describe el estado de llegada"
            labelPlacement="stacked"
            fill="outline"
            name="otherCondition"
            maxlength="120"
            [(ngModel)]="value.otherCondition"
          />
        }
        <ion-input
          label="Cantidad inicial de aves"
          labelPlacement="stacked"
          fill="outline"
          name="initialCount"
          type="number"
          inputmode="numeric"
          min="1"
          step="1"
          [(ngModel)]="value.initial_count"
        />
        <ion-input
          label="Semana de cierre"
          labelPlacement="stacked"
          fill="outline"
          name="endWeek"
          type="number"
          inputmode="numeric"
          min="1"
          [max]="maxWeeks[value.kind]"
          step="1"
          [(ngModel)]="value.end_week"
        />
        @if (value.kind === 'broilers') {
          <p class="age-note">La semana 7 es opcional.</p>
        }
      </fieldset>
      @if (error()) {
        <p role="alert">{{ error() }}</p>
      }
      <div class="nido-actions">
        <ion-button type="submit" [disabled]="busy()">{{ flock() ? 'Guardar cambios' : 'Crear lote' }}</ion-button>
        <ion-button type="button" fill="clear" [disabled]="busy()" (click)="cancelled.emit()">Cancelar</ion-button>
      </div>
    </form>
  `,
  styles: `
    .flock-fields {
      display: grid;
      gap: 12px;
      padding: 0;
      margin: 0;
      border: 0;
      min-width: 0;
    }
    .age-note {
      margin: 0;
      font-size: 0.875rem;
    }
  `,
})
export class FlockFormComponent {
  private readonly service = inject(FlocksService);
  readonly flock = input<Flock>();
  readonly hasWeeks = input(false);
  readonly cancelled = output<void>();
  readonly saved = output<string>();
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly maxWeeks = MAX_END_WEEK;

  protected readonly form = linkedSignal(() => {
    const flock = this.flock();
    const kind = flock?.kind ?? 'layers';
    const condition = flock?.arrival_condition ?? '';
    const custom = !!condition && !this.conditions(kind).includes(condition);
    const weeks = flock?.arrival_age_weeks ?? 1;
    return {
      kind,
      name: flock?.name ?? '',
      arrival_date: flock?.arrival_date ?? flockDate(),
      age: weeks,
      inDays: false,
      condition: custom ? 'Otro' : condition,
      otherCondition: custom ? condition : '',
      initial_count: flock?.initial_count ?? null,
      end_week: flock?.end_week ?? DEFAULT_END_WEEK[kind],
    };
  });

  protected conditions(kind: FlockKind): string[] {
    return kind === 'layers'
      ? ['Excelente', 'Cansadas', 'Deshidratadas', 'Con bajas']
      : ['Activos y uniformes', 'Cansados', 'Deshidratados', 'Con bajas'];
  }

  protected changeKind(kind: FlockKind): void {
    const value = this.form();
    if (kind === value.kind) return;
    this.form.set({
      ...value,
      kind,
      age: 1,
      inDays: kind === 'broilers',
      end_week: DEFAULT_END_WEEK[kind],
      condition: '',
      otherCondition: '',
    });
  }

  protected changeAgeUnit(inDays: boolean): void {
    const value = this.form();
    if (inDays === value.inDays) return;
    this.form.set({ ...value, inDays, age: inDays ? value.age * 7 : Math.ceil(value.age / 7) });
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    const value = this.form();
    const condition = value.condition === 'Otro' ? value.otherCondition.trim() : value.condition;
    const max = MAX_END_WEEK[value.kind];
    const age = value.inDays ? Math.ceil(Number(value.age) / 7) : Number(value.age);
    const checks = [
      ['Nombre', textError(value.name, 100, 1)],
      ['Fecha de llegada', dateError(value.arrival_date)],
      ['Edad al llegar', numberError(value.age, 1, value.inDays ? max * 7 : max, 0)],
      ['Estado de llegada', textError(condition, 120, 1)],
      ['Cantidad inicial', numberError(value.initial_count, 1, MAX_INTEGER, 0)],
      ['Semana de cierre', numberError(value.end_week, age, max, 0)],
    ];
    const invalid = checks.find(([, message]) => message);
    if (invalid) {
      this.error.set(invalid.join('. '));
      return;
    }

    const fields: FlockFields = {
      kind: value.kind,
      name: value.name.trim(),
      arrival_date: value.arrival_date,
      arrival_age_weeks: age,
      arrival_condition: condition,
      initial_count: Number(value.initial_count),
      end_week: Number(value.end_week),
    };
    this.busy.set(true);
    this.error.set('');
    try {
      const flock = this.flock();
      const id = flock ? (await this.service.update(flock.id, fields)).id : await this.service.create(fields);
      this.saved.emit(id);
    } catch (error) {
      this.error.set(
        (error as { code?: string }).code === '23514'
          ? 'Revisa los datos del lote y asegúrate de que incluyan las semanas ya registradas.'
          : `No se pudo guardar el lote de ${FLOCK_KINDS[fields.kind].toLowerCase()}.`,
      );
    } finally {
      this.busy.set(false);
    }
  }
}
