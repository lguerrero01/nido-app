import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonInput, IonItem, IonList, IonText } from '@ionic/angular';

import { AuthService, authErrorMessage } from '../../core/auth.service';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-login',
  imports: [
    IonHeader,
    IonContent,
    IonList,
    IonItem,
    IonInput,
    IonButton,
    IonText,
    FormsModule,
    RouterLink,
    ToolbarComponent,
  ],
  template: `
    <ion-header><app-toolbar title="Ingresar" /></ion-header>
    <ion-content class="ion-padding">
      <form class="max-w narrow" (ngSubmit)="submit()">
        <img src="assets/logo.svg" alt="Nido" />
        <ion-list>
          <ion-item
            ><ion-input label="Correo" labelPlacement="stacked" type="email" name="email" [(ngModel)]="email" required
          /></ion-item>
          <ion-item
            ><ion-input
              label="Contraseña"
              labelPlacement="stacked"
              type="password"
              name="password"
              [(ngModel)]="password"
              required
          /></ion-item>
        </ion-list>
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
  styles: `
    img {
      display: block;
      height: 64px;
      margin: 24px auto;
    }
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Ruta a la que volver tras ingresar (query param ?next=). */
  readonly next = input<string>();
  email = '';
  password = '';
  readonly loading = signal(false);
  readonly error = signal('');

  async submit(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.signIn(this.email, this.password);
      this.router.navigateByUrl(this.next() || '/tienda');
    } catch (e) {
      this.error.set(authErrorMessage(e, 'Correo o contraseña incorrectos.'));
    } finally {
      this.loading.set(false);
    }
  }
}
