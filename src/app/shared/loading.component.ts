import { Component } from '@angular/core';
import { IonSpinner } from '@ionic/angular';

/** Spinner centrado mientras carga una lista o pantalla. */
@Component({
  selector: 'app-loading',
  imports: [IonSpinner],
  template: `<ion-spinner name="crescent" aria-label="Cargando" />`,
  styles: `
    :host {
      display: flex;
      justify-content: center;
      padding: 48px 0;
      color: var(--nido-wine);
    }
  `,
})
export class LoadingComponent {}
