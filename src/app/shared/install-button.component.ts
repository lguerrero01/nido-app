import { Component, inject } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular';

import { PwaInstallService } from '../core/pwa-install.service';

@Component({
  selector: 'app-install-button',
  imports: [IonButton, IonIcon],
  template: `
    @if (pwaInstall.showInstallButton()) {
      <aside class="install-banner" aria-label="Instalar Nido" animate.enter="nido-enter">
        <ion-icon name="download-outline" aria-hidden="true" />
        <strong>Instala Nido</strong>
        <ion-button fill="outline" (click)="pwaInstall.requestInstall()">Instalar</ion-button>
        <ion-button
          fill="clear"
          aria-label="Cerrar aviso para instalar Nido"
          (click)="pwaInstall.dismissInstallButton()"
        >
          <ion-icon slot="icon-only" name="close-outline" aria-hidden="true" />
        </ion-button>
      </aside>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .install-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 8px;
      margin-block: 12px;
      padding: 4px 8px 4px 12px;
      border: 1px solid var(--nido-border);
      border-radius: var(--nido-radius);
      background: var(--nido-surface);
      font-size: 0.9rem;
    }
    strong {
      flex: 1;
    }
    .install-banner > ion-icon {
      color: var(--nido-brown);
      font-size: 1.15rem;
    }
    ion-button {
      --color: var(--nido-brown);
      margin: 0;
    }
  `,
})
export class InstallButtonComponent {
  protected readonly pwaInstall = inject(PwaInstallService);
}
