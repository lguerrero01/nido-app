import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonText,
} from '@ionic/angular';

import type { RegisterData } from '../../core/auth.service';
import { AuthService } from '../../core/auth.service';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-register',
  imports: [
    IonHeader,
    IonContent,
    IonSegment,
    IonSegmentButton,
    IonLabel,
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
    <ion-header><app-toolbar title="Registro" back="/login" /></ion-header>
    <ion-content class="ion-padding">
      <form class="max-w narrow" (ngSubmit)="submit()">
        <ion-segment [(ngModel)]="data.role" name="role">
          <ion-segment-button value="regular"><ion-label>Usuario</ion-label></ion-segment-button>
          <ion-segment-button value="socio"><ion-label>Socio / Empresa</ion-label></ion-segment-button>
        </ion-segment>

        <ion-list>
          @if (data.role === 'regular') {
            <ion-item
              ><ion-input
                label="Nombre de usuario"
                labelPlacement="stacked"
                name="username"
                [(ngModel)]="data.username"
                required
            /></ion-item>
          } @else {
            <ion-item
              ><ion-input
                label="Nombre de empresa"
                labelPlacement="stacked"
                name="company"
                [(ngModel)]="data.company_name"
                required
            /></ion-item>
            <ion-item
              ><ion-input label="Cédula / RIF" labelPlacement="stacked" name="rif" [(ngModel)]="data.rif" required
            /></ion-item>
          }
          <ion-item
            ><ion-input
              label="Correo"
              labelPlacement="stacked"
              type="email"
              name="email"
              [(ngModel)]="data.email"
              required
          /></ion-item>
          <ion-item
            ><ion-input
              label="N° de teléfono"
              labelPlacement="stacked"
              type="tel"
              name="phone"
              [(ngModel)]="data.phone"
              required
          /></ion-item>
          <ion-item
            ><ion-input label="Dirección" labelPlacement="stacked" name="address" [(ngModel)]="data.address" required
          /></ion-item>
          <ion-item
            ><ion-input
              label="Contraseña"
              labelPlacement="stacked"
              type="password"
              name="password"
              [(ngModel)]="data.password"
              minlength="8"
              required
          /></ion-item>
        </ion-list>

        @if (error()) {
          <ion-text color="danger"
            ><p>{{ error() }}</p></ion-text
          >
        }
        <ion-button expand="block" type="submit" [disabled]="loading()">Crear cuenta</ion-button>
        <ion-button expand="block" fill="clear" routerLink="/login">Ya tengo cuenta</ion-button>
      </form>
    </ion-content>
  `,
  styles: `
    ion-segment {
      margin-bottom: 12px;
    }
  `,
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  data: RegisterData = { role: 'regular', email: '', password: '', phone: '', address: '' };
  readonly loading = signal(false);
  readonly error = signal('');

  async submit(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.register(this.data);
      // Tras registrarse, el siguiente paso es pagar la membresía.
      this.router.navigateByUrl('/membresia');
    } catch (e) {
      this.error.set((e as Error).message || 'No se pudo crear la cuenta.');
    } finally {
      this.loading.set(false);
    }
  }
}
