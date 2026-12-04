import { Component } from '@angular/core';
import { IonContent, IonHeader } from '@ionic/angular';

import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-about',
  imports: [IonHeader, IonContent, ToolbarComponent],
  template: `
    <ion-header><app-toolbar title="Nosotros" /></ion-header>
    <ion-content class="ion-padding">
      <div class="max-w narrow nido-card">
        <img src="assets/brand/logo-vino-512.png" alt="Nido" class="logo" />
        <h1 class="nido-section-title">El ecosistema del avicultor</h1>
        <!-- TODO: texto de "Nosotros" del cliente -->
        <p>Tienda, biblioteca técnica, herramientas y asesoría para productores avícolas, en un solo lugar.</p>
      </div>
    </ion-content>
  `,
  styles: `
    .logo {
      height: 72px;
      margin: 4px 0;
    }
  `,
})
export class AboutPage {}
