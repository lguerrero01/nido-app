import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonCheckbox, IonContent, IonHeader, IonInput, IonText } from '@ionic/angular';

import { AuthService, authErrorMessage } from '../../core/auth.service';
import { emailError, normalizeEmail, passwordError } from '../../core/validation';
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
            #emailModel="ngModel"
            maxlength="254"
            inputmode="email"
            [errorText]="emailError(email) ?? ''"
            [class.ion-invalid]="!!emailError(email)"
            [class.ion-touched]="emailModel.touched"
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
            maxlength="1024"
            name="password"
            [(ngModel)]="password"
            required
            #passwordModel="ngModel"
            minlength="8"
            [errorText]="passwordError(password) ?? ''"
            [class.ion-invalid]="!!passwordError(password)"
            [class.ion-touched]="passwordModel.touched"
          >
            <app-password-toggle slot="end" [(visible)]="passwordVisible" />
          </ion-input>
        </div>
        <ion-button fill="clear" routerLink="/recuperar" [queryParams]="{ email: email || null }">
          ¿Olvidaste tu contraseña?
        </ion-button>
        <ion-checkbox name="rememberEmail" [ngModel]="rememberEmail" (ngModelChange)="setRememberEmail($event)">
          Recordar mi correo
        </ion-checkbox>
        @if (auth.suspensionNotice()) {
          <ion-text color="danger">
            <p>Tu cuenta está suspendida. <a routerLink="/contacto">Escríbenos</a> para más información.</p>
          </ion-text>
        } @else if (error()) {
          <ion-text color="danger"
            ><p>{{ error() }}</p></ion-text
          >
        }
        <ion-button expand="block" type="submit" [disabled]="loading() || emailError(email) || passwordError(password)"
          >Ingresar</ion-button
        >
        <ion-button expand="block" fill="clear" routerLink="/registro">¿No tienes cuenta? Regístrate</ion-button>
      </form>
    </ion-content>
  `,
})
export class LoginPage {
  readonly emailError = emailError;
  readonly passwordError = passwordError;

  protected readonly auth = inject(AuthService);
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
    if (this.loading() || emailError(this.email) || passwordError(this.password)) return;
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.signIn(normalizeEmail(this.email), this.password);
      if (this.auth.suspensionNotice()) return;
      if (this.rememberEmail) localStorage.setItem(REMEMBERED_EMAIL, normalizeEmail(this.email));
      this.router.navigateByUrl(this.next() || '/tienda');
    } catch (e) {
      this.error.set(authErrorMessage(e, 'Correo o contraseña incorrectos.'));
    } finally {
      this.loading.set(false);
    }
  }
}
