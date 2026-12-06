import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonCheckbox, IonContent, IonHeader, IonInput, IonText } from '@ionic/angular';

import { AuthService, authErrorMessage } from '../../core/auth.service';
import { PasswordToggleComponent } from '../../shared/password-toggle.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

const REMEMBERED_EMAIL = 'nido.login.email';

@Component({
  selector: 'app-login',
  imports: [
    IonHeader,
    IonContent,
    IonInput,
    IonButton,
    IonCheckbox,
    IonText,
    FormsModule,
    RouterLink,
    PasswordToggleComponent,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Ingresar" /></ion-header>
    <ion-content class="ion-padding">
      <form class="max-w narrow nido-card" (ngSubmit)="submit()">
        <h1 class="nido-section-title">Ingresar</h1>
        <div class="form-group">
          <ion-input
            mode="md"
            fill="outline"
            label="Correo"
            labelPlacement="stacked"
            type="email"
            autocomplete="email"
            name="email"
            [(ngModel)]="email"
            required
          />
        </div>
        <div class="form-group">
          <ion-input
            mode="md"
            fill="outline"
            label="Contraseña"
            labelPlacement="stacked"
            [type]="passwordVisible() ? 'text' : 'password'"
            autocomplete="current-password"
            name="password"
            [(ngModel)]="password"
            required
          >
            <app-password-toggle slot="end" [(visible)]="passwordVisible" />
          </ion-input>
        </div>
        <ion-checkbox name="rememberEmail" [ngModel]="rememberEmail" (ngModelChange)="setRememberEmail($event)">
          Recordar mi correo
        </ion-checkbox>
        @if (error()) {
          <ion-text color="danger"
            ><p>{{ error() }}</p></ion-text
          >
        }
        <ion-button expand="block" type="submit" [disabled]="loading()">Ingresar</ion-button>
        <ion-button expand="block" fill="clear" routerLink="/registro">¿No tienes cuenta? Regístrate</ion-button>
      </form>
    </ion-content>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Ruta a la que volver tras ingresar (query param ?next=). */
  readonly next = input<string>();
  email = localStorage.getItem(REMEMBERED_EMAIL) ?? '';
  rememberEmail = true;

  password = '';
  readonly passwordVisible = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');

  setRememberEmail(remember: boolean): void {
    this.rememberEmail = remember;
    if (!remember) localStorage.removeItem(REMEMBERED_EMAIL);
  }

  async submit(): Promise<void> {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.signIn(this.email, this.password);
      if (this.rememberEmail) localStorage.setItem(REMEMBERED_EMAIL, this.email.trim());
      this.router.navigateByUrl(this.next() || '/tienda');
    } catch (e) {
      this.error.set(authErrorMessage(e, 'Correo o contraseña incorrectos.'));
    } finally {
      this.loading.set(false);
    }
  }
}
