import { DatePipe } from '@angular/common';
import { Component, computed, inject, resource, signal } from '@angular/core';
import {
  AlertController,
  IonButton,
  IonChip,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
} from '@ionic/angular';

import { AdminService } from '../../core/admin.service';
import type { AdminUser } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

type UserFilter = 'all' | 'active' | 'suspended' | 'members' | 'nonmembers';

@Component({
  selector: 'app-admin-users',
  imports: [
    IonHeader,
    IonContent,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    IonList,
    IonItem,
    IonLabel,
    IonChip,
    IonButton,
    SkeletonComponent,
    DatePipe,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Usuarios" back="/admin" /></ion-header>
    <ion-content>
      <div class="max-w">
        <ion-searchbar
          aria-label="Buscar cuentas"
          placeholder="Buscar por nombre, correo, usuario, empresa o teléfono"
          (ionInput)="search.set($event.detail.value ?? '')"
        />
        <ion-item>
          <ion-select
            cancelText="Cancelar"
            okText="Aceptar"
            label="Filtrar cuentas"
            [value]="filter()"
            (ionChange)="filter.set($event.detail.value)"
          >
            <ion-select-option value="all">Todos</ion-select-option>
            <ion-select-option value="active">Activos</ion-select-option>
            <ion-select-option value="suspended">Suspendidos</ion-select-option>
            <ion-select-option value="members">Con membresía</ion-select-option>
            <ion-select-option value="nonmembers">Sin membresía</ion-select-option>
          </ion-select>
        </ion-item>
        @if (items.isLoading()) {
          <app-skeleton variant="row" [count]="3" style="--nido-skeleton-height: 140px" />
        } @else if (items.hasValue()) {
          <p class="ion-padding-horizontal" aria-live="polite">
            {{ visibleUsers().length }} de {{ items.value().length }} cuentas
          </p>
          <ion-list>
            @for (user of visibleUsers(); track user.id) {
              <ion-item animate.enter="nido-enter">
                <ion-label class="ion-text-wrap">
                  <h2>{{ user.full_name || user.username || user.company_name || 'Cuenta sin nombre' }}</h2>
                  <p>{{ user.email || 'Sin correo' }} · {{ user.phone || 'Sin teléfono' }}</p>
                  <p>Registro: {{ user.created_at | date: 'short' }}</p>
                  <p>Último acceso: {{ (user.last_sign_in_at | date: 'short') || 'Sin registro' }}</p>
                  <ion-chip>
                    {{ membershipLabels[user.membership_status] }}
                    @if (user.membership_ends_at) {
                      · {{ user.membership_ends_at | date: 'dd/MM/yyyy' }}
                    }
                  </ion-chip>
                  @if (user.suspended_at) {
                    <ion-chip color="danger">Suspendida</ion-chip>
                    @if (user.suspended_reason) {
                      <p>Motivo: {{ user.suspended_reason }}</p>
                    }
                  }
                  @if (user.role !== 'admin') {
                    <div class="nido-actions">
                      <ion-button
                        fill="outline"
                        [color]="user.suspended_at ? 'primary' : 'danger'"
                        [disabled]="busy()"
                        (click)="toggleSuspension(user)"
                        >{{ user.suspended_at ? 'Reactivar' : 'Suspender' }}</ion-button
                      >
                    </div>
                  }
                </ion-label>
              </ion-item>
            } @empty {
              <p class="nido-empty">No se encontraron cuentas.</p>
            }
          </ion-list>
        } @else {
          <p class="nido-empty">No se pudo cargar la lista de cuentas.</p>
          <ion-button fill="clear" (click)="items.reload()">Reintentar</ion-button>
        }
      </div>
    </ion-content>
  `,
})
export class AdminUsersPage {
  private readonly admin = inject(AdminService);
  private readonly alert = inject(AlertController);
  private readonly toast = inject(ToastService);

  readonly membershipLabels = {
    activa: 'Membresía activa',
    prueba: 'En prueba',
    vencida: 'Membresía vencida',
    ninguna: 'Sin membresía',
  };
  readonly search = signal('');
  readonly filter = signal<UserFilter>('all');
  readonly busy = signal(false);
  readonly items = resource({ loader: () => this.admin.users() });
  readonly visibleUsers = computed(() => {
    const query = this.search().trim().toLowerCase();
    const filter = this.filter();
    return (this.items.value() ?? []).filter((user) => {
      const suspended = !!user.suspended_at;
      const member = user.membership_status === 'activa' || user.membership_status === 'prueba';
      if (
        (filter === 'active' && suspended) ||
        (filter === 'suspended' && !suspended) ||
        (filter === 'members' && !member) ||
        (filter === 'nonmembers' && member)
      )
        return false;

      return (
        !query ||
        [user.email, user.username, user.full_name, user.company_name, user.phone].some((value) =>
          value?.toLowerCase().includes(query),
        )
      );
    });
  });

  async toggleSuspension(user: AdminUser): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    const suspend = !user.suspended_at;
    try {
      const confirm = await this.alert.create({
        header: suspend ? 'Suspender cuenta' : 'Reactivar cuenta',
        message: suspend
          ? '¿Quieres bloquear el acceso de esta cuenta?'
          : '¿Quieres restablecer el acceso de esta cuenta?',
        inputs: suspend
          ? [{ name: 'reason', type: 'textarea', placeholder: 'Motivo opcional', attributes: { maxlength: 500 } }]
          : [],
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          { text: suspend ? 'Suspender' : 'Reactivar', role: 'confirm' },
        ],
      });
      await confirm.present();
      const { role, data } = await confirm.onDidDismiss<{ values?: { reason?: string } }>();
      if (role !== 'confirm') return;
      await this.admin.setSuspended(user.id, suspend, data?.values?.reason ?? null);
      this.items.reload();
      await this.toast.show(suspend ? 'Cuenta suspendida.' : 'Cuenta reactivada.', 2500);
    } catch {
      await this.toast.show('No se pudo actualizar la cuenta. Intenta de nuevo.', 2500);
    } finally {
      this.busy.set(false);
    }
  }
}
