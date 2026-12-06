import { Component, model } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { eyeOffOutline, eyeOutline } from 'ionicons/icons';

addIcons({ eyeOutline, eyeOffOutline });

@Component({
  selector: 'app-password-toggle',
  imports: [IonButton, IonIcon],
  template: `
    <ion-button
      type="button"
      fill="clear"
      [attr.aria-label]="visible() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
      (click)="visible.set(!visible())"
    >
      <ion-icon slot="icon-only" [name]="visible() ? 'eye-off-outline' : 'eye-outline'" aria-hidden="true" />
    </ion-button>
  `,
})
export class PasswordToggleComponent {
  readonly visible = model(false);
}
