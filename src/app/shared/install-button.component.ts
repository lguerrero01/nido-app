import { Component, inject } from '@angular/core';
import { IonIcon } from '@ionic/angular';

import { PwaInstallService } from '../core/pwa-install.service';

@Component({
  selector: 'app-install-button',
  imports: [IonIcon],
  template: `
    <div class="nido-install-pill nido-enter">
      <button type="button" aria-label="Instalar la app Nido" (click)="pwaInstall.requestInstall()">
        <ion-icon name="download-outline" aria-hidden="true" />
        Instalar
      </button>
      <button type="button" aria-label="Ocultar botón de instalar" (click)="pwaInstall.dismissInstallButton()">
        <ion-icon name="close-outline" aria-hidden="true" />
      </button>
    </div>
  `,
  styles: `
    :host {
      position: relative;
      z-index: 2;
    }
    .nido-install-pill {
      position: absolute;
      inset-inline-end: 12px;
      bottom: 12px;
      display: flex;
      border-radius: 999px;
      background: var(--nido-red);
      color: white;
      box-shadow: var(--nido-shadow);
    }
    button {
      display: flex;
      align-items: center;
      gap: 6px;
      min-height: 44px;
      padding-inline: 14px 8px;
      border-radius: 999px 0 0 999px;
      background: transparent;
      color: inherit;
      font-weight: 700;
    }
    button + button {
      justify-content: center;
      min-width: 44px;
      padding: 0;
      border-radius: 0 999px 999px 0;
    }
    button:focus-visible {
      outline: 2px solid currentColor;
      outline-offset: -4px;
    }
    ion-icon {
      font-size: 1.1rem;
    }
  `,
})
export class InstallButtonComponent {
  protected readonly pwaInstall = inject(PwaInstallService);
}
