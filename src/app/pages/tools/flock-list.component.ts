import { DatePipe } from '@angular/common';
import { Component, inject, resource, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonItem, IonLabel, IonList } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { SkeletonComponent } from '../../shared/skeleton.component';

import { FLOCK_KINDS } from './flock-data';
import { FlockFormComponent } from './flock-form.component';
import { FlocksService } from './flocks.service';

@Component({
  selector: 'app-flock-list',
  imports: [DatePipe, RouterLink, IonButton, IonItem, IonLabel, IonList, SkeletonComponent, FlockFormComponent],
  template: `
    @if (creating()) {
      <h3>Nuevo lote</h3>
      <app-flock-form (cancelled)="creating.set(false)" (saved)="open($event)" />
    } @else {
      <ion-button (click)="creating.set(true)">Nuevo lote</ion-button>
      @if (items.isLoading()) {
        <app-skeleton variant="row" [count]="3" label="Cargando tus lotes" />
      } @else if (items.hasValue()) {
        <ion-list>
          @for (flock of items.value(); track flock.id) {
            <ion-item [routerLink]="['/herramientas/lotes', flock.id]" [detail]="true">
              <ion-label class="ion-text-wrap">
                <h3>{{ flock.name }}</h3>
                <p>{{ kinds[flock.kind] }} · {{ flock.arrival_date | date: 'mediumDate' : 'UTC' }}</p>
                @if (flock.closed_at) {
                  <p>Lote cerrado</p>
                }
              </ion-label>
            </ion-item>
          } @empty {
            <p class="nido-empty">Todavía no tienes lotes registrados.</p>
          }
        </ion-list>
      } @else if (items.error()) {
        <p role="alert">No se pudieron cargar tus lotes.</p>
        <ion-button fill="outline" (click)="items.reload()">Reintentar</ion-button>
      }
    }
  `,
})
export class FlockListComponent {
  private readonly service = inject(FlocksService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly creating = signal(false);
  protected readonly kinds = FLOCK_KINDS;
  protected readonly items = resource({
    params: () => this.auth.session()?.user.id,
    loader: ({ params, abortSignal }) => this.service.list(params, abortSignal),
  });

  refresh(): void {
    this.items.reload();
  }

  protected open(id: string): void {
    this.creating.set(false);
    this.refresh();
    void this.router.navigate(['/herramientas/lotes', id]);
  }
}
