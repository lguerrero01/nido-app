import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon, IonInput } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { ExitConfirmationService } from '../../core/exit-confirmation.service';
import { COMMON_PAGES } from '../../core/nav';
import { OrderNotificationsService, unreadOrderLabel } from '../../core/order-notifications.service';
import { ToastService } from '../../core/toast.service';
import { usernameError } from '../../core/validation';
import { InstallButtonComponent } from '../../shared/install-button.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-profile',
  imports: [IonButton, IonContent, IonHeader, IonIcon, IonInput, RouterLink, ToolbarComponent, InstallButtonComponent],
  template: `
    <ion-header><app-toolbar title="Perfil" /></ion-header>
    <ion-content class="ion-padding">
      <app-install-button class="max-w narrow" />
      <main class="max-w narrow nido-card">
        <h1>{{ name() }}</h1>
        <form (submit)="saveUsername($event)">
          <div class="form-group">
            <ion-input
              mode="md"
              fill="outline"
              label="Nombre de usuario"
              labelPlacement="stacked"
              autocomplete="username"
              [maxlength]="24"
              [disabled]="saving()"
              [value]="username()"
              (ionInput)="editUsername($event.detail.value ?? '')"
            />
            @if (error()) {
              <p class="nido-field-error" role="alert">{{ error() }}</p>
            }
          </div>
          <ion-button type="submit" expand="block" fill="outline" [disabled]="saving()">
            {{ saving() ? 'Guardando…' : 'Guardar nombre de usuario' }}
          </ion-button>
        </form>
        @if (auth.trialLabel(); as trialLabel) {
          <p>{{ trialLabel }}</p>
        } @else {
          <p>{{ auth.hasFullAccess() ? 'Membresía activa' : 'Sin membresía activa' }}</p>
        }
        <ion-button expand="block" routerLink="/membresia">
          <ion-icon slot="start" name="ribbon-outline" aria-hidden="true" />
          {{ auth.trialLabel() || !auth.hasFullAccess() ? 'Activar membresía' : 'Ver membresía' }}
        </ion-button>
        <ion-button expand="block" fill="outline" [routerLink]="buyback.url">
          <ion-icon slot="start" [name]="buyback.icon" aria-hidden="true" />
          {{ buyback.title }}
        </ion-button>
        <ion-button expand="block" fill="outline" [routerLink]="orders.url" [attr.aria-label]="ordersLabel()">
          <ion-icon slot="start" [name]="orders.icon" aria-hidden="true" />
          {{ orders.title }}
          @if (unreadCount(); as count) {
            <span slot="end" class="order-notification-badge" aria-hidden="true">{{ count }}</span>
          }
        </ion-button>
        @if (auth.isAdmin()) {
          <ion-button expand="block" fill="outline" routerLink="/admin">
            <ion-icon slot="start" name="settings-outline" aria-hidden="true" />
            Administración
          </ion-button>
        }
        <ion-button expand="block" fill="clear" (click)="signOut()">
          <ion-icon slot="start" name="log-out-outline" aria-hidden="true" />
          Cerrar sesión
        </ion-button>
      </main>
    </ion-content>
  `,
  styles: `
    ion-button {
      min-height: 44px;
    }
  `,
})
export class ProfilePage {
  protected readonly auth = inject(AuthService);
  private readonly exitConfirmation = inject(ExitConfirmationService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly username = linkedSignal(() => this.auth.profile()?.username ?? '');
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly orders = COMMON_PAGES.orders;
  protected readonly buyback = COMMON_PAGES.buyback;
  protected readonly unreadCount = inject(OrderNotificationsService).unreadCount;
  protected readonly ordersLabel = computed(() => unreadOrderLabel(this.orders.title, this.unreadCount()));
  protected readonly name = computed(() => {
    const profile = this.auth.profile();
    return profile?.full_name || profile?.username || 'Mi perfil';
  });

  protected async signOut(): Promise<void> {
    await this.exitConfirmation.signOut();
    if (!this.auth.isLoggedIn()) await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  protected editUsername(value: string): void {
    this.username.set(value);
    this.error.set('');
  }

  protected async saveUsername(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (this.saving()) return;
    const username = this.username().trim();
    const invalid = usernameError(username);
    if (invalid) return this.error.set(invalid);

    this.error.set('');
    this.saving.set(true);
    try {
      await this.auth.updateUsername(username);
      await this.toast.show('Nombre de usuario guardado.');
    } catch (error) {
      this.error.set(
        (error as { code?: string })?.code === '23505'
          ? 'Ese nombre de usuario ya está en uso. Elige otro.'
          : 'No se pudo guardar el nombre de usuario. Intenta de nuevo.',
      );
    } finally {
      this.saving.set(false);
    }
  }
}
