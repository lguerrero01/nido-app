import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonIcon, IonItem, IonLabel, IonList } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { eggOutline, imagesOutline, receiptOutline } from 'ionicons/icons';

import { ToolbarComponent } from '../../shared/toolbar.component';

addIcons({ eggOutline, imagesOutline, receiptOutline });

/** Inicio del panel de administración. */
@Component({
  selector: 'app-admin',
  imports: [IonHeader, IonContent, IonList, IonItem, IonIcon, IonLabel, RouterLink, ToolbarComponent],
  template: `
    <ion-header><app-toolbar title="Administración" /></ion-header>
    <ion-content>
      <ion-list class="max-w">
        @for (s of sections; track s.title) {
          <ion-item [routerLink]="s.path" [detail]="true">
            <ion-icon slot="start" [name]="s.icon" color="primary" aria-hidden="true" />
            <ion-label>{{ s.title }}</ion-label>
          </ion-item>
        }
      </ion-list>
      <section class="max-w nido-card ion-padding ion-margin-top" aria-labelledby="admin-community-title">
        <h2 id="admin-community-title" class="nido-section-title">Comunidad y comunicados</h2>
        <ion-list>
          <ion-item routerLink="comunicados" [detail]="true">
            <ion-icon slot="start" name="megaphone-outline" color="primary" aria-hidden="true" />
            <ion-label>Comunicados</ion-label>
          </ion-item>
          <ion-item routerLink="moderacion" [detail]="true">
            <ion-icon slot="start" name="shield-checkmark-outline" color="primary" aria-hidden="true" />
            <ion-label>Moderación</ion-label>
          </ion-item>
        </ion-list>
      </section>
    </ion-content>
  `,
})
export class AdminPage {
  readonly sections = [
    { title: 'Usuarios', path: 'usuarios', icon: 'people-outline' },
    { title: 'Registro de lotes', path: 'lotes', icon: 'egg-outline' },
    { title: 'Membresías y pagos', path: 'membresias', icon: 'ribbon-outline' },
    { title: 'Métodos de pago', path: 'pagos', icon: 'cash-outline' },
    { title: 'Solicitudes de servicio', path: 'solicitudes', icon: 'chatbubbles-outline' },
    { title: 'Tasa de cambio del día', path: 'tasa', icon: 'cash-outline' },
    { title: 'Productos', path: 'productos', icon: 'storefront-outline' },
    { title: 'Aves en venta', path: 'aves', icon: 'egg-outline' },
    { title: 'Banners y ofertas', path: 'banners', icon: 'images-outline' },
    { title: 'Biblioteca (artículos e imágenes)', path: 'biblioteca', icon: 'book-outline' },
    { title: 'Pedidos', path: 'pedidos', icon: 'receipt-outline' },
    { title: 'Ofertas de compra', path: 'compras', icon: 'cash-outline' },
  ];
}
