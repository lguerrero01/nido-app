import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { ExitConfirmationService } from '../../core/exit-confirmation.service';
import { COMMON_PAGES } from '../../core/nav';
import { OrderNotificationsService, unreadOrderLabel } from '../../core/order-notifications.service';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-profile',
  imports: [IonButton, IonContent, IonHeader, IonIcon, RouterLink, ToolbarComponent],
  template: `
    <ion-header><app-toolbar title="Perfil" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow nido-card">
        <h1>{{ name() }}</h1>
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
}
