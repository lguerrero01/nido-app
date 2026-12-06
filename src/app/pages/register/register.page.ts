import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonText,
} from '@ionic/angular';

import type { RegisterData } from '../../core/auth.service';
import { AuthService, authErrorMessage } from '../../core/auth.service';
import { normalizeVenezuelanPhone, PHONE_ERROR } from '../../core/phone';
import { PasswordToggleComponent } from '../../shared/password-toggle.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-register',
  imports: [
    IonHeader,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonInput,
    IonButton,
    IonText,
    FormsModule,
    RouterLink,
    PasswordToggleComponent,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Registro" back="/login" /></ion-header>
    <ion-content class="ion-padding">
      @if (sentTo(); as email) {
        <div class="max-w narrow nido-card" role="status">
          <h2 class="nido-section-title">Revisa tu correo</h2>
          <p>
            Te enviamos un enlace a <strong>{{ email }}</strong> para confirmar tu cuenta. Después de confirmarla,
            ingresa con tu correo y contraseña.
          </p>
          <p class="hint">Si no llega en unos minutos, revisa la carpeta de spam.</p>
          <ion-button expand="block" routerLink="/login">Ir a ingresar</ion-button>
        </div>
      } @else {
        <form class="max-w narrow nido-card" (ngSubmit)="submit()">
          <h1 class="nido-section-title">Crear cuenta</h1>
          <ion-segment class="lib-tabs" mode="ios" [(ngModel)]="data.role" name="role">
            <ion-segment-button value="regular"><ion-label>Usuario</ion-label></ion-segment-button>
            <ion-segment-button value="socio"><ion-label>Socio / Empresa</ion-label></ion-segment-button>
          </ion-segment>

          @if (data.role === 'regular') {
            <div class="form-group">
              <ion-input
                mode="md"
                fill="outline"
                label="Nombre de usuario"
                labelPlacement="stacked"
                name="username"
                [(ngModel)]="data.username"
                required
              />
            </div>
          } @else {
            <div class="form-group">
              <ion-input
                mode="md"
                fill="outline"
                label="Nombre de empresa"
                labelPlacement="stacked"
                name="company"
                [(ngModel)]="data.company_name"
                required
              />
            </div>
            <div class="form-group">
              <ion-input
                mode="md"
                fill="outline"
                label="Cédula / RIF"
                labelPlacement="stacked"
                name="rif"
                [(ngModel)]="data.rif"
                required
              />
            </div>
          }
          <div class="form-group">
            <ion-input
              mode="md"
              fill="outline"
              label="Correo"
              labelPlacement="stacked"
              type="email"
              autocomplete="email"
              name="email"
              [(ngModel)]="data.email"
              required
            />
          </div>
          <div class="form-group">
            <ion-input
              mode="md"
              fill="outline"
              label="N° de teléfono"
              labelPlacement="stacked"
              type="tel"
              autocomplete="tel"
              (ionBlur)="phoneTouched.set(true)"
              [attr.aria-invalid]="phoneInvalid() ? true : null"
              aria-describedby="register-phone-error"
              name="phone"
              [(ngModel)]="data.phone"
              required
            />
            @if (phoneInvalid()) {
              <ion-text color="danger"
                ><p id="register-phone-error" role="alert">{{ phoneError }}</p></ion-text
              >
            }
          </div>
          <div class="form-group">
            <ion-input
              mode="md"
              fill="outline"
              label="Dirección"
              labelPlacement="stacked"
              name="address"
              [(ngModel)]="data.address"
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
              autocomplete="new-password"
              name="password"
              [(ngModel)]="data.password"
              minlength="8"
              required
            >
              <app-password-toggle slot="end" [(visible)]="passwordVisible" />
            </ion-input>
          </div>

          @if (error()) {
            <ion-text color="danger"
              ><p>{{ error() }}</p></ion-text
            >
          }
          <ion-button expand="block" type="submit" [disabled]="loading() || phoneInvalid()">Crear cuenta</ion-button>
          <ion-button expand="block" fill="clear" routerLink="/login">Ya tengo cuenta</ion-button>
        </form>
      }
    </ion-content>
  `,
  styles: `
    ion-segment {
      margin-bottom: 12px;
    }
    .hint {
      color: var(--nido-brown);
    }
  `,
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  data: RegisterData = { role: 'regular', email: '', password: '', phone: '', address: '' };
  readonly passwordVisible = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  /** Correo al que se mandó la confirmación. */
  readonly sentTo = signal('');

  readonly phoneTouched = signal(false);
  readonly phoneError = PHONE_ERROR;

  phoneInvalid(): boolean {
    return this.phoneTouched() && !normalizeVenezuelanPhone(this.data.phone);
  }

  async submit(): Promise<void> {
    this.phoneTouched.set(true);
    const phone = normalizeVenezuelanPhone(this.data.phone);
    if (!phone || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    try {
      // Tras registrarse, el siguiente paso es pagar la membresía (también desde el enlace del mail).
      const loggedIn = await this.auth.register({ ...this.data, phone }, 'membresia');
      if (loggedIn) this.router.navigateByUrl('/membresia');
      else this.sentTo.set(this.data.email);
    } catch (e) {
      this.error.set(authErrorMessage(e, 'No se pudo crear la cuenta.'));
    } finally {
      this.loading.set(false);
    }
  }
}
