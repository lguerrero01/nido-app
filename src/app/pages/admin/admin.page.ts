import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonItem, IonLabel, IonList } from '@ionic/angular';

import { ToolbarComponent } from '../../shared/toolbar.component';

/** Inicio del panel. Las secciones sin ruta todavía se cargan desde el Table Editor de Supabase. */
@Component({
  selector: 'app-admin',
  imports: [IonHeader, IonContent, IonList, IonItem, IonLabel, RouterLink, ToolbarComponent],
  template: `
    <ion-header><app-toolbar title="Administración" /></ion-header>
    <ion-content>
      <ion-list class="max-w">
        @for (s of sections; track s.title) {
          <ion-item [routerLink]="s.path" [detail]="!!s.path">
            <ion-label
              >{{ s.title }}
              @if (!s.path) {
                <p>Próximamente (por ahora, desde Supabase)</p>
              }
            </ion-label>
          </ion-item>
        }
      </ion-list>
    </ion-content>
  `,
})
export class AdminPage {
  readonly sections = [
    { title: 'Membresías y pagos', path: 'membresias' },
    { title: 'Solicitudes de servicio', path: 'solicitudes' },
    { title: 'Tasa de cambio del día', path: 'tasa' },
    { title: 'Productos', path: 'productos' },
    { title: 'Aves en venta', path: null },
    { title: 'Banners y ofertas', path: null },
    { title: 'Biblioteca (artículos e imágenes)', path: null },
    { title: 'Pedidos', path: null },
  ];
}
