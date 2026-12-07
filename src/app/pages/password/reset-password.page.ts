import type { OnInit } from '@angular/core';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonInput, IonText } from '@ionic/angular';

import { AuthService, authErrorMessage } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { passwordError } from '../../core/validation';
import { PasswordToggleComponent } from '../../shared/password-toggle.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-reset-password',
  imports: [
    IonHeader,
    IonContent,
    IonInput,
    IonButton,
    IonText,
    FormsModule,
    RouterLink,
    PasswordToggleComponent,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Nueva contraseña" /></ion-header>
    <ion-content class="ion-padding">
      <div class="max-w narrow nido-card">
        <h1 class="nido-section-title">Nueva contraseña</h1>
        @if (!ready()) {
          <p role="status">Verificando el enlace…</p>
        } @else if (linkError() || !auth.session()) {
          <p role="alert">El enlace venció o ya se usó. Pide uno nuevo.</p>
          <ion-button expand="block" routerLink="/recuperar">Pedir un nuevo enlace</ion-button>
        } @else {
          <form (ngSubmit)="submit()">
            <div class="form-group">
              <ion-input
                mode="md"
                fill="outline"
                label="Nueva contraseña"
                labelPlacement="stacked"
                [type]="passwordVisible() ? 'text' : 'password'"
                autocomplete="new-password"
                name="password"
                [(ngModel)]="password"
                required
                minlength="8"
                maxlength="1024"
                #passwordModel="ngModel"
                [errorText]="passwordError(password) ?? ''"
                [class.ion-invalid]="!!passwordError(password)"
                [class.ion-touched]="passwordModel.touched"
              >
                <app-password-toggle slot="end" [(visible)]="passwordVisible" />
              </ion-input>
            </div>
            <div class="form-group">
              <ion-input
                mode="md"
                fill="outline"
                label="Repite la contraseña"
                labelPlacement="stacked"
                [type]="confirmationVisible() ? 'text' : 'password'"
                autocomplete="new-password"
                name="confirmation"
                [(ngModel)]="confirmation"
                required
                minlength="8"
                maxlength="1024"
                #confirmationModel="ngModel"
                [errorText]="confirmationError() ?? ''"
                [class.ion-invalid]="!!confirmationError()"
                [class.ion-touched]="confirmationModel.touched"
              >
                <app-password-toggle slot="end" [(visible)]="confirmationVisible" />
              </ion-input>
            </div>
            @if (error()) {
              <ion-text color="danger"
                ><p role="alert">{{ error() }}</p></ion-text
              >
            }
            <ion-button
              expand="block"
              type="submit"
              [disabled]="loading() || passwordError(password) || confirmationError()"
            >
              Guardar contraseña
            </ion-button>
          </form>
        }
      </div>
    </ion-content>
  `,
})
export class ResetPasswordPage implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly passwordError = passwordError;
  readonly ready = signal(false);
  readonly linkError = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly passwordVisible = signal(false);
  readonly confirmationVisible = signal(false);
  password = '';
  confirmation = '';

  async ngOnInit(): Promise<void> {
    const url = new URL(window.location.href);
    const hashParams = new URLSearchParams(url.hash.slice(1));
    this.linkError.set(
      [hashParams, url.searchParams].some(
        (params) => params.has('error') || params.has('error_code') || params.has('error_description'),
      ),
    );

    // Supabase necesita el fragmento para establecer la sesión del enlace.
    await this.auth.ready;
    if (window.location.href === url.href && url.hash) {
      window.history.replaceState(window.history.state, '', url.pathname + url.search);
    }
    this.ready.set(true);
  }

  confirmationError(): string | null {
    return (
      passwordError(this.confirmation) ?? (this.password === this.confirmation ? null : 'Las contraseñas no coinciden.')
    );
  }

  async submit(): Promise<void> {
    if (
      !this.ready() ||
      this.linkError() ||
      !this.auth.session() ||
      this.loading() ||
      passwordError(this.password) ||
      this.confirmationError()
    ) {
      return;
    }
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.updatePassword(this.password);
    } catch (e) {
      this.error.set(authErrorMessage(e, 'No se pudo actualizar la contraseña. Intenta de nuevo.'));
      return;
    } finally {
      this.loading.set(false);
    }
    this.password = '';
    this.confirmation = '';
    await this.toast.show('Listo, tu contraseña se actualizó.');
    await this.router.navigateByUrl('/tienda', { replaceUrl: true });
  }
}
