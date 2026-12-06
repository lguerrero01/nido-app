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
import { normalizeVenezuelanPhone } from '../../core/phone';
import {
  textError,
  emailError,
  normalizeEmail,
  documentError,
  normalizeDocument,
  passwordError,
  phoneError,
} from '../../core/validation';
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
                #usernameModel="ngModel"
                maxlength="120"
                autocomplete="username"
                [errorText]="textError(data.username, 120, 1) ?? ''"
                [class.ion-invalid]="!!textError(data.username, 120, 1)"
                [class.ion-touched]="usernameModel.touched"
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
                #company_nameModel="ngModel"
                maxlength="120"
                autocomplete="organization"
                [errorText]="textError(data.company_name, 120, 1) ?? ''"
                [class.ion-invalid]="!!textError(data.company_name, 120, 1)"
                [class.ion-touched]="company_nameModel.touched"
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
                #rifModel="ngModel"
                maxlength="20"
                autocapitalize="characters"
                [errorText]="documentError(data.rif ?? '') ?? ''"
                [class.ion-invalid]="!!documentError(data.rif ?? '')"
                [class.ion-touched]="rifModel.touched"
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
              #emailModel="ngModel"
              maxlength="254"
              inputmode="email"
              [errorText]="emailError(data.email) ?? ''"
              [class.ion-invalid]="!!emailError(data.email)"
              [class.ion-touched]="emailModel.touched"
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
              name="phone"
              [(ngModel)]="data.phone"
              required
              #phoneModel="ngModel"
              maxlength="24"
              inputmode="tel"
              [errorText]="phoneError(data.phone) ?? ''"
              [class.ion-invalid]="!!phoneError(data.phone)"
              [class.ion-touched]="phoneModel.touched"
            />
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
              #addressModel="ngModel"
              maxlength="1000"
              autocomplete="street-address"
              [errorText]="textError(data.address, 1000, 1) ?? ''"
              [class.ion-invalid]="!!textError(data.address, 1000, 1)"
              [class.ion-touched]="addressModel.touched"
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
              maxlength="1024"
              name="password"
              [(ngModel)]="data.password"
              minlength="8"
              required
              #passwordModel="ngModel"
              [errorText]="passwordError(data.password) ?? ''"
              [class.ion-invalid]="!!passwordError(data.password)"
              [class.ion-touched]="passwordModel.touched"
            >
              <app-password-toggle slot="end" [(visible)]="passwordVisible" />
            </ion-input>
          </div>

          @if (error()) {
            <ion-text color="danger"
              ><p>{{ error() }}</p></ion-text
            >
          }
          <ion-button expand="block" type="submit" [disabled]="loading() || !valid()">Crear cuenta</ion-button>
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
  readonly textError = textError;
  readonly emailError = emailError;
  readonly documentError = documentError;
  readonly passwordError = passwordError;
  readonly phoneError = phoneError;

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  data: RegisterData = { role: 'regular', email: '', password: '', phone: '', address: '' };
  readonly passwordVisible = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  /** Correo al que se mandó la confirmación. */
  readonly sentTo = signal('');

  valid(): boolean {
    const { role, username, company_name, rif, email, phone, address, password } = this.data;
    return (
      !(role === 'regular'
        ? textError(username, 120, 1)
        : textError(company_name, 120, 1) || documentError(rif ?? '')) &&
      !emailError(email) &&
      !phoneError(phone) &&
      !textError(address, 1000, 1) &&
      !passwordError(password)
    );
  }

  async submit(): Promise<void> {
    const phone = normalizeVenezuelanPhone(this.data.phone);
    if (!phone || !this.valid() || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    try {
      // Tras registrarse, el siguiente paso es pagar la membresía (también desde el enlace del mail).
      const loggedIn = await this.auth.register(
        {
          ...this.data,
          phone,
          email: normalizeEmail(this.data.email),
          address: this.data.address.trim(),
          username: this.data.role === 'regular' ? this.data.username?.trim() : undefined,
          company_name: this.data.role === 'socio' ? this.data.company_name?.trim() : undefined,
          rif: this.data.role === 'socio' ? normalizeDocument(this.data.rif ?? '') : undefined,
        },
        'membresia',
      );
      if (loggedIn) this.router.navigateByUrl('/membresia');
      else this.sentTo.set(normalizeEmail(this.data.email));
    } catch (e) {
      this.error.set(authErrorMessage(e, 'No se pudo crear la cuenta.'));
    } finally {
      this.loading.set(false);
    }
  }
}
