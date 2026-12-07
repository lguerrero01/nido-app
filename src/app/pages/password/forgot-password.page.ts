import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonInput, IonText } from '@ionic/angular';
import { isAuthRetryableFetchError } from '@supabase/supabase-js';

import { AuthService, authErrorMessage } from '../../core/auth.service';
import { emailError, normalizeEmail } from '../../core/validation';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-forgot-password',
  imports: [IonHeader, IonContent, IonInput, IonButton, IonText, FormsModule, RouterLink, ToolbarComponent],
  template: `
    <ion-header><app-toolbar title="Recuperar contraseña" back="/login" /></ion-header>
    <ion-content class="ion-padding">
      <form class="max-w narrow nido-card" (ngSubmit)="submit()">
        <h1 class="nido-section-title">Recuperar contraseña</h1>
        @if (sent()) {
          <p role="status">
            Si existe una cuenta con ese correo, te enviamos un enlace para crear una nueva contraseña. Revisa también
            la carpeta de spam.
          </p>
        } @else {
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
          @if (error()) {
            <ion-text color="danger"
              ><p role="alert">{{ error() }}</p></ion-text
            >
          }
          <ion-button expand="block" type="submit" [disabled]="loading() || emailError(email)">
            Enviar enlace
          </ion-button>
        }
        <ion-button expand="block" fill="clear" routerLink="/login">Volver a ingresar</ion-button>
      </form>
    </ion-content>
  `,
})
export class ForgotPasswordPage {
  private readonly auth = inject(AuthService);

  readonly emailError = emailError;
  email = inject(ActivatedRoute).snapshot.queryParamMap.get('email') ?? '';
  readonly loading = signal(false);
  readonly sent = signal(false);
  readonly error = signal('');

  async submit(): Promise<void> {
    if (this.loading() || this.sent() || emailError(this.email)) return;
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.requestPasswordReset(normalizeEmail(this.email));
      this.sent.set(true);
    } catch (e) {
      const { code, status } = (e as { code?: string; status?: number } | null) ?? {};
      if (status === 429 || code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit') {
        this.error.set(authErrorMessage(e, 'Pediste demasiados correos. Espera unos minutos e intenta de nuevo.'));
      } else if (isAuthRetryableFetchError(e)) {
        this.error.set('No pudimos conectar con el servicio. Intenta de nuevo.');
      } else {
        this.sent.set(true);
      }
    } finally {
      this.loading.set(false);
    }
  }
}
