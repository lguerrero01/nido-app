import { Component, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonIcon, IonItem, IonLabel, IonList } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  cardOutline,
  clipboardOutline,
  eggOutline,
  imagesOutline,
  receiptOutline,
  swapHorizontalOutline,
} from 'ionicons/icons';

import { AdminService } from '../../core/admin.service';
import { ToolbarComponent } from '../../shared/toolbar.component';

addIcons({ cardOutline, clipboardOutline, eggOutline, imagesOutline, receiptOutline, swapHorizontalOutline });

@Component({
  selector: 'app-admin',
  imports: [IonHeader, IonContent, IonList, IonItem, IonIcon, IonLabel, RouterLink, ToolbarComponent],
  template: `
    <ion-header><app-toolbar title="Administración" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w">
        @for (group of groups; track group.title) {
          <section class="admin-group" [attr.aria-labelledby]="'admin-group-' + $index">
            <h2 class="nido-section-title" [id]="'admin-group-' + $index">{{ group.title }}</h2>
            <ion-list>
              @for (item of group.items; track item.path) {
                <ion-item [routerLink]="item.path" [detail]="true">
                  <ion-icon slot="start" [name]="item.icon" color="primary" aria-hidden="true" />
                  <ion-label class="ion-text-wrap">{{ item.title }}</ion-label>
                  @if (counts.value()?.[item.path]; as count) {
                    <span slot="end" class="nido-badge" [attr.aria-label]="count + ' pendientes'">{{ count }}</span>
                  }
                </ion-item>
              }
            </ion-list>
          </section>
        }
      </main>
    </ion-content>
  `,
  styles: `
    main {
      display: grid;
      align-items: start;
      gap: 16px;
    }
    @media (min-width: 720px) {
      main {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    .admin-group h2 {
      margin-top: 0;
    }
    ion-list {
      overflow: hidden;
      padding: 0;
      border: 1px solid var(--nido-border);
      border-radius: var(--nido-radius);
      background: var(--nido-surface);
    }
    ion-item {
      --background: var(--nido-surface);
    }
    ion-item:last-child {
      --inner-border-width: 0;
    }
  `,
})
export class AdminPage {
  private readonly admin = inject(AdminService);
  protected readonly counts = resource({ loader: ({ abortSignal }) => this.admin.pendingCounts(abortSignal) });

  protected readonly groups = [
    {
      title: 'Ventas',
      items: [
        { title: 'Pedidos', path: 'pedidos', icon: 'receipt-outline' },
        { title: 'Membresías y pagos', path: 'membresias', icon: 'ribbon-outline' },
        { title: 'Métodos de pago', path: 'pagos', icon: 'card-outline' },
        { title: 'Tasa de cambio', path: 'tasa', icon: 'swap-horizontal-outline' },
        { title: 'Ofertas de compra', path: 'compras', icon: 'cash-outline' },
      ],
    },
    {
      title: 'Catálogo',
      items: [
        { title: 'Productos', path: 'productos', icon: 'storefront-outline' },
        { title: 'Aves en venta', path: 'aves', icon: 'egg-outline' },
        { title: 'Banners y ofertas', path: 'banners', icon: 'images-outline' },
        { title: 'Biblioteca', path: 'biblioteca', icon: 'book-outline' },
      ],
    },
    {
      title: 'Usuarios',
      items: [
        { title: 'Usuarios', path: 'usuarios', icon: 'people-outline' },
        { title: 'Registro de lotes', path: 'lotes', icon: 'clipboard-outline' },
        { title: 'Solicitudes de servicio', path: 'solicitudes', icon: 'chatbubbles-outline' },
      ],
    },
    {
      title: 'Comunidad',
      items: [
        { title: 'Comunicados', path: 'comunicados', icon: 'megaphone-outline' },
        { title: 'Moderación', path: 'moderacion', icon: 'shield-checkmark-outline' },
      ],
    },
  ];

  ionViewWillEnter(): void {
    this.counts.reload();
  }
}
