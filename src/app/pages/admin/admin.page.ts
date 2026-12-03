import { Component } from '@angular/core';
import { IonContent, IonHeader, IonItem, IonLabel, IonList } from '@ionic/angular';

import { ToolbarComponent } from '../../shared/toolbar.component';

/**
 * Panel de administración (pendiente).
 * Mientras tanto, la carga de productos, aves, banners, tasa, artículos y la activación
 * de membresías se hace desde el Table Editor de Supabase.
 */
@Component({
  selector: 'app-admin',
  imports: [IonHeader, IonContent, IonList, IonItem, IonLabel, ToolbarComponent],
  template: `
    <ion-header><app-toolbar title="Administración" /></ion-header>
    <ion-content>
      <ion-list class="max-w">
        @for (s of sections; track s) {
          <ion-item
            ><ion-label
              >{{ s }}
              <p>Próximamente</p></ion-label
            ></ion-item
          >
        }
      </ion-list>
    </ion-content>
  `,
})
export class AdminPage {
  readonly sections = [
    'Productos y aves',
    'Banners y ofertas',
    'Tasa de cambio del día',
    'Biblioteca (artículos e imágenes)',
    'Membresías y pagos',
    'Solicitudes de servicio',
    'Pedidos',
  ];
}
