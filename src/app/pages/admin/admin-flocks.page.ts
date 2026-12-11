import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
} from '@ionic/angular';

import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';
import { FLOCK_KINDS, flockDeviations } from '../tools/flock-data';
import type { FlockKind } from '../tools/flock-reference';
import { FlocksService } from '../tools/flocks.service';

@Component({
  selector: 'app-admin-flocks',
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    IonButton,
    IonCheckbox,
    IonContent,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    SkeletonComponent,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Registro de lotes" back="/admin" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w">
        <h1 class="nido-section-title">Lotes</h1>
        <ion-searchbar
          aria-label="Buscar lotes"
          placeholder="Buscar por lote o por dueño"
          (ionInput)="search.set($event.detail.value ?? '')"
        />
        <ion-item>
          <ion-select
            cancelText="Cancelar"
            okText="Aceptar"
            label="Tipo de lote"
            [value]="kind()"
            (ionChange)="kind.set($event.detail.value)"
          >
            <ion-select-option value="all">Todos</ion-select-option>
            <ion-select-option value="layers">{{ kinds.layers }}</ion-select-option>
            <ion-select-option value="broilers">{{ kinds.broilers }}</ion-select-option>
          </ion-select>
        </ion-item>
        <ion-item>
          <ion-checkbox [checked]="onlyDeviations()" (ionChange)="onlyDeviations.set($event.detail.checked)">
            Solo lotes con desvíos
          </ion-checkbox>
        </ion-item>
        @if (items.isLoading()) {
          <app-skeleton variant="row" [count]="3" label="Cargando lotes" />
        } @else if (items.hasValue()) {
          <p aria-live="polite">
            {{ filtered().length }} de {{ items.value().length }} lotes · Carga más reciente primero
          </p>
          <ion-list>
            @for (lot of filtered(); track lot.id) {
              <ion-item [routerLink]="['/admin/lotes', lot.id]" [detail]="true">
                <ion-label class="ion-text-wrap">
                  <h2>{{ lot.name }} · {{ kinds[lot.kind] }}</h2>
                  <p>
                    {{ lot.full_name || lot.username || 'Cuenta sin nombre' }}
                    @if (lot.username && lot.full_name) {
                      · {{ lot.username }}
                    }
                    @if (lot.email) {
                      · {{ lot.email }}
                    }
                    @if (lot.phone) {
                      · {{ lot.phone }}
                    }
                  </p>
                  <p>
                    {{ lot.closed_at ? 'Cerrado en semana' : 'Semana actual' }} {{ lot.current_week || '—' }} · Aves
                    vivas {{ lot.live_count | number }} · Mortalidad {{ lot.mortality_pct | number: '1.0-2' }} %
                  </p>
                  <p>
                    @if (lot.last_week !== null) {
                      Última semana registrada {{ lot.last_week }} · {{ lot.last_week_at | date: 'short' }}
                    } @else {
                      Sin registros semanales
                    }
                  </p>
                  @if (lot.last_loaded_at && lot.last_loaded_at !== lot.last_week_at) {
                    <p>Última carga {{ lot.last_loaded_at | date: 'short' }}</p>
                  }
                  <p>
                    Alertas enviadas {{ lot.alert_count }}
                    @if (lot.hasDeviation) {
                      · <strong>Con desvíos</strong>
                    }
                  </p>
                </ion-label>
              </ion-item>
            } @empty {
              <p class="nido-empty">No hay lotes que coincidan con la búsqueda.</p>
            }
          </ion-list>
        } @else if (items.error()) {
          <p role="alert">No se pudieron cargar los lotes.</p>
          <ion-button fill="outline" (click)="items.reload()">Reintentar</ion-button>
        }
      </main>
    </ion-content>
  `,
})
export class AdminFlocksPage {
  private readonly service = inject(FlocksService);
  protected readonly kinds = FLOCK_KINDS;
  protected readonly search = signal('');
  protected readonly kind = signal<FlockKind | 'all'>('all');
  protected readonly onlyDeviations = signal(false);
  protected readonly items = resource({
    loader: ({ abortSignal }) => this.service.listAdmin(abortSignal),
  });

  private readonly rows = computed(() =>
    (this.items.value() ?? []).map((lot) => {
      let live = lot.initial_count;
      const hasDeviation = lot.measurements.some((row) => {
        live -= row.mortality;
        return flockDeviations(lot.kind, row, live).length > 0;
      });
      return { ...lot, hasDeviation };
    }),
  );

  protected readonly filtered = computed(() => {
    const query = this.search().trim().toLocaleLowerCase('es-VE');
    const kind = this.kind();
    const onlyDeviations = this.onlyDeviations();
    return this.rows().filter(
      (lot) =>
        (kind === 'all' || lot.kind === kind) &&
        (!onlyDeviations || lot.hasDeviation) &&
        [lot.name, lot.full_name, lot.username, lot.email, lot.phone].some((value) =>
          value?.toLocaleLowerCase('es-VE').includes(query),
        ),
    );
  });

  ionViewWillEnter(): void {
    this.items.reload();
  }
}
