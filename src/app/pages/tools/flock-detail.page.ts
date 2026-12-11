import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AlertController,
  IonButton,
  IonContent,
  IonHeader,
  IonSelect,
  IonSelectOption,
  IonTextarea,
} from '@ionic/angular';

import { textError } from '../../core/validation';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

import { currentFlockWeek, FLOCK_KINDS, flockDeviations, hasLaying, layingPercent, NOTES_LIMIT } from './flock-data';
import type { Flock, FlockWeek } from './flock-data';
import { FlockFormComponent } from './flock-form.component';
import { FLOCK_REFERENCE } from './flock-reference';
import { FlockWeekComponent } from './flock-week.component';
import { FlocksService } from './flocks.service';

@Component({
  selector: 'app-flock-detail',
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    IonButton,
    IonContent,
    IonHeader,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    SkeletonComponent,
    ToolbarComponent,
    FlockFormComponent,
    FlockWeekComponent,
  ],
  templateUrl: './flock-detail.page.html',
  styles: `
    main {
      display: grid;
      gap: 16px;
    }
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
      gap: 12px;
    }
    dl,
    dd,
    .week-list {
      margin: 0;
    }
    dd {
      margin-top: 4px;
      font-weight: 700;
    }
    .week-list {
      list-style: none;
      padding: 0;
    }
    .week-list > li {
      border-block-end: 1px solid var(--ion-color-light-shade);
    }
    .week-toggle {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      width: 100%;
      min-height: 44px;
      background: transparent;
      color: inherit;
      text-align: start;
      padding: 12px 8px;
    }
    .week-toggle > span {
      margin-inline-start: auto;
    }
    .current {
      border-inline-start: 4px solid var(--ion-color-primary);
    }
    .flag {
      color: var(--ion-color-warning-contrast);
      background: var(--ion-color-warning);
      border-radius: 6px;
      padding: 2px 6px;
    }
    .week-panel {
      padding: 8px 12px;
    }
    .alert-form {
      display: grid;
      gap: 12px;
    }
    .alert-message {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
  `,
})
export class FlockDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialogs = inject(AlertController);
  private readonly service = inject(FlocksService);
  private readonly id = this.route.snapshot.paramMap.get('id')!;
  protected readonly admin = this.route.snapshot.data['admin'] === true;
  protected readonly back = this.admin ? '/admin/lotes' : '/herramientas?modo=lotes';
  protected readonly kinds = FLOCK_KINDS;
  protected readonly notesLimit = NOTES_LIMIT;
  protected readonly editing = signal(false);
  protected readonly busy = signal(false);
  protected readonly feedback = signal('');
  protected readonly alertFeedback = signal('');
  protected readonly alertWeek = signal<number | null>(null);
  protected readonly alertMessage = signal('');
  private readonly visit = signal(0);
  protected readonly detail = resource({
    params: () => this.id,
    loader: ({ abortSignal }) => this.service.detail(this.id, this.admin, abortSignal),
  });
  protected readonly alerts = resource({
    params: () => this.id,
    loader: ({ abortSignal }) => this.service.alerts(this.id, abortSignal),
  });
  protected readonly current = computed(() => {
    this.visit();
    return this.detail.hasValue() ? currentFlockWeek(this.detail.value().flock) : 0;
  });
  protected readonly openWeek = linkedSignal(() => this.current());
  protected readonly summary = computed(() => {
    if (!this.detail.hasValue()) return null;
    const { flock, weeks } = this.detail.value();
    const saved = new Map(weeks.map((row) => [row.week, row]));
    const totalLosses = weeks.reduce((total, row) => total + row.mortality, 0);
    let live = flock.initial_count;
    let lastLaying: number | null = null;
    const rows = Array.from({ length: flock.end_week - flock.arrival_age_weeks + 1 }, (_, index) => {
      const week = flock.arrival_age_weeks + index;
      const record = saved.get(week);
      const liveBefore = live;
      live -= record?.mortality ?? 0;
      if (record && hasLaying(flock.kind, week)) lastLaying = layingPercent(record, live);
      return {
        week,
        record,
        liveBefore,
        maxMortality: flock.initial_count - totalLosses + (record?.mortality ?? 0),
        hasDeviation: !!record && flockDeviations(flock.kind, record, live).length > 0,
        optional: FLOCK_REFERENCE[flock.kind][week - 1].optional,
      };
    });
    return { rows, totalLosses, live, lastLaying, mortalityPct: (100 * totalLosses) / flock.initial_count };
  });

  ionViewWillEnter(): void {
    this.visit.update((value) => value + 1);
    this.detail.reload();
    this.alerts.reload();
  }

  protected toggleWeek(week: number): void {
    this.openWeek.update((open) => (open === week ? 0 : week));
  }

  protected weekSaved(row: FlockWeek): void {
    if (!this.detail.hasValue()) return;
    const { flock, weeks } = this.detail.value();
    this.detail.set({ flock, weeks: [...weeks.filter(({ week }) => week !== row.week), row] });
  }

  protected editSaved(): void {
    this.editing.set(false);
    this.feedback.set('Datos del lote guardados.');
    this.detail.reload();
  }

  protected async changeStatus(flock: Flock, remove: boolean): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.feedback.set('');
    try {
      const action = remove ? 'Borrar lote' : 'Cerrar lote';
      const dialog = await this.dialogs.create({
        header: action,
        message: remove
          ? 'Se borrarán el lote, sus registros semanales y sus alertas.'
          : 'Las semanas quedarán disponibles para consulta.',
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          { text: action, role: 'confirm' },
        ],
      });
      await dialog.present();
      if ((await dialog.onDidDismiss()).role !== 'confirm') return;
      if (remove) {
        await this.service.remove(flock.id);
        await this.router.navigateByUrl(this.back, { replaceUrl: true });
      } else {
        await this.service.update(flock.id, { closed_at: new Date().toISOString() });
        this.detail.reload();
        this.feedback.set('Lote cerrado.');
      }
    } catch {
      this.feedback.set(remove ? 'No se pudo borrar el lote.' : 'No se pudo cerrar el lote.');
    } finally {
      this.busy.set(false);
    }
  }

  protected async sendAlert(): Promise<void> {
    if (this.busy() || !this.admin) return;
    const message = this.alertMessage().trim();
    const error = textError(message, NOTES_LIMIT, 1);
    if (error) {
      this.alertFeedback.set(error);
      return;
    }
    this.busy.set(true);
    this.alertFeedback.set('');
    try {
      await this.service.sendAlert(this.id, this.alertWeek(), message);
      this.alertMessage.set('');
      this.alertWeek.set(null);
      this.alertFeedback.set('Alerta enviada.');
      this.alerts.reload();
    } catch {
      this.alertFeedback.set('No se pudo enviar la alerta. Revisa si la semana sigue disponible.');
    } finally {
      this.busy.set(false);
    }
  }
}
