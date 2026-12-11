import { DatePipe } from '@angular/common';
import { afterNextRender, Component, computed, inject, Injector, resource, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonIcon, IonInput, IonItem, IonLabel, IonList } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { CatalogService } from '../../core/catalog.service';
import { ExitConfirmationService } from '../../core/exit-confirmation.service';
import { COMMON_PAGES } from '../../core/nav';
import { OrderNotificationsService, unreadOrderLabel } from '../../core/order-notifications.service';
import { ToastService } from '../../core/toast.service';
import { usernameError } from '../../core/validation';
import { initials } from '../../shared/initials';
import { InstallButtonComponent } from '../../shared/install-button.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-profile',
  imports: [
    DatePipe,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    RouterLink,
    ToolbarComponent,
    InstallButtonComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Perfil" /></ion-header>
    <ion-content class="ion-padding">
      <app-install-button class="max-w narrow" />
      <main class="max-w narrow nido-card">
        <header class="profile-heading">
          <span class="nido-avatar" aria-hidden="true">{{ avatar() }}</span>
          <div>
            <h1>{{ name() }}</h1>
            <p>{{ auth.session()?.user?.email }}</p>
            @if (membership.isLoading()) {
              <span class="nido-badge nido-status" role="status">Consultando membresía…</span>
            } @else if (membership.error()) {
              <span class="nido-badge nido-status" role="status">Estado no disponible</span>
            } @else if (membership.value()?.current; as current) {
              <span class="nido-badge nido-status active">
                Activa
                @if (current.ends_at) {
                  · vence {{ current.ends_at | date: 'dd/MM/yyyy' }}
                }
              </span>
            } @else if (auth.trialLabel()) {
              <span class="nido-badge nido-status trial"
                >Prueba · {{ trialDays() }} {{ trialDays() === 1 ? 'día' : 'días' }}</span
              >
            } @else {
              <span class="nido-badge nido-status">Sin membresía</span>
            }
          </div>
        </header>
        @if (editing()) {
          <form (submit)="saveUsername($event)">
            <div class="form-group">
              <ion-input
                #usernameInput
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
            <ion-button type="submit" [disabled]="saving()">
              {{ saving() ? 'Guardando…' : 'Guardar' }}
            </ion-button>
            <ion-button type="button" fill="clear" [disabled]="saving()" (click)="editing.set(false)"
              >Cancelar</ion-button
            >
          </form>
        } @else {
          <div class="username-row">
            <div><strong>Nombre de usuario</strong><br />{{ auth.profile()?.username || 'Sin definir' }}</div>
            <ion-button fill="clear" (click)="startEditing()">Editar</ion-button>
          </div>
        }
        <nav aria-label="Opciones de perfil">
          <ion-list>
            @for (item of actions(); track item.url) {
              <ion-item
                [routerLink]="item.url"
                [attr.aria-label]="item.url === orders.url ? ordersLabel() : null"
                [detail]="true"
              >
                <ion-icon slot="start" [name]="item.icon" color="primary" aria-hidden="true" />
                <ion-label class="ion-text-wrap">{{ item.title }}</ion-label>
                @if (item.url === orders.url && unreadCount(); as count) {
                  <span slot="end" class="nido-badge" aria-hidden="true">{{ count }}</span>
                }
              </ion-item>
            }
          </ion-list>
        </nav>
        <footer>
          <ion-button fill="clear" (click)="signOut()">Cerrar sesión</ion-button>
        </footer>
      </main>
    </ion-content>
  `,
  styles: `
    .profile-heading,
    .username-row {
      display: flex;
      align-items: center;
      gap: 12px;
      overflow-wrap: anywhere;
    }
    .profile-heading > div {
      min-width: 0;
    }
    .profile-heading .nido-avatar {
      width: 3.5rem;
      font-size: 1.25rem;
    }
    .profile-heading h1,
    .profile-heading p {
      margin: 0 0 4px;
    }
    .username-row {
      justify-content: space-between;
    }
    form,
    .username-row,
    footer {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid var(--nido-border);
    }
    ion-item {
      --min-height: 48px;
    }
  `,
})
export class ProfilePage {
  protected readonly auth = inject(AuthService);
  private readonly exitConfirmation = inject(ExitConfirmationService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly injector = inject(Injector);
  private readonly usernameInput = viewChild<IonInput>('usernameInput');
  private readonly catalog = inject(CatalogService);
  protected readonly membership = resource({
    params: () => this.auth.session()?.user.id,
    loader: ({ params, abortSignal }) => this.catalog.membership(params, abortSignal),
  });
  protected readonly trialDays = this.auth.trialDays;
  protected readonly editing = signal(false);
  protected readonly username = signal('');
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly orders = COMMON_PAGES.orders;
  protected readonly actions = computed(() => [
    { title: 'Ver membresía', url: '/membresia', icon: 'ribbon-outline' },
    COMMON_PAGES.buyback,
    this.orders,
    { title: 'Mis solicitudes', url: '/servicios/solicitudes', icon: 'chatbubbles-outline' },
    { title: 'Notificaciones', url: '/notificaciones', icon: 'notifications-outline' },
    ...(this.auth.isAdmin() ? [{ title: 'Administración', url: '/admin', icon: 'settings-outline' }] : []),
  ]);
  protected readonly unreadCount = inject(OrderNotificationsService).unreadCount;
  protected readonly ordersLabel = computed(() => unreadOrderLabel(this.orders.title, this.unreadCount()));
  protected readonly name = computed(() => {
    const profile = this.auth.profile();
    return profile?.full_name || profile?.username || 'Mi perfil';
  });

  protected readonly avatar = computed(() => initials(this.name()));

  ionViewWillEnter(): void {
    this.membership.reload();
  }

  protected startEditing(): void {
    this.username.set(this.auth.profile()?.username ?? '');
    this.error.set('');
    this.editing.set(true);
    afterNextRender(() => void this.usernameInput()?.setFocus(), { injector: this.injector });
  }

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
      this.editing.set(false);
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
