import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonText, IonTextarea } from '@ionic/angular';

import { CatalogService } from '../../core/catalog.service';
import type { ServiceType } from '../../core/models';
import { SERVICES } from '../../core/models';
import { textError } from '../../core/validation';
import { ToolbarComponent } from '../../shared/toolbar.component';

/** Solicitud de servicio (asesoría, visitas, despachos, veterinaria) guardada en service_requests. */
@Component({
  selector: 'app-services',
  imports: [IonHeader, IonContent, IonTextarea, IonButton, IonText, FormsModule, RouterLink, ToolbarComponent],
  template: `
    <ion-header><app-toolbar [title]="info().title" /></ion-header>
    <ion-content class="ion-padding">
      <div class="max-w narrow nido-card">
        <h1 class="nido-section-title">{{ info().title }}</h1>
        <p>{{ info().intro }}</p>
        @if (sent()) {
          <ion-text color="tertiary"
            ><p>Recibimos tu solicitud. Puedes ver las respuestas en Mis solicitudes.</p></ion-text
          >
          <ion-button fill="outline" routerLink="/servicios/solicitudes">Mis solicitudes</ion-button>
        } @else {
          @let fieldError = messageError();
          <div class="form-group">
            <ion-textarea
              mode="md"
              fill="outline"
              label="Mensaje"
              labelPlacement="stacked"
              [autoGrow]="true"
              rows="5"
              [(ngModel)]="message"
              placeholder="Ubicación, tipo y cantidad de aves, qué necesitas…"
              #messageModel="ngModel"
              maxlength="2000"
              required
              [errorText]="fieldError ?? ''"
              [class.ion-invalid]="!!fieldError"
              [class.ion-touched]="messageModel.touched"
            />
          </div>
          @if (error()) {
            <ion-text color="danger"
              ><p>{{ error() }}</p></ion-text
            >
          }
          <ion-button expand="block" class="ion-margin-top" [disabled]="fieldError || sending()" (click)="send()"
            >Enviar solicitud</ion-button
          >
        }
      </div>
    </ion-content>
  `,
})
export class ServicesPage {
  private readonly catalog = inject(CatalogService);

  readonly type = input.required<ServiceType>();
  readonly info = computed(() => SERVICES[this.type()] ?? SERVICES.asesoria);
  readonly sending = signal(false);
  readonly sent = signal(false);
  readonly error = signal('');
  message = '';

  protected messageError(): string | null {
    return textError(this.message, 2000, 1);
  }

  async send(): Promise<void> {
    if (this.sending() || this.messageError()) return;
    this.sending.set(true);
    this.error.set('');
    try {
      await this.catalog.requestService(this.type(), this.message.trim());
      this.sent.set(true);
    } catch {
      this.error.set('No se pudo enviar. Intenta de nuevo.');
    } finally {
      this.sending.set(false);
    }
  }
}
