import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { ActivatedRouteSnapshot } from '@angular/router';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { IonApp, IonContent, IonIcon, IonMenu, IonMenuToggle, IonRouterOutlet } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  addOutline,
  bookOutline,
  calculatorOutline,
  callOutline,
  carOutline,
  cartOutline,
  cashOutline,
  closeOutline,
  cubeOutline,
  downloadOutline,
  searchOutline,
  chatbubblesOutline,
  informationCircleOutline,
  lockClosedOutline,
  logInOutline,
  logOutOutline,
  medkitOutline,
  megaphoneOutline,
  notificationsOutline,
  peopleOutline,
  personCircleOutline,
  receiptOutline,
  ribbonOutline,
  settingsOutline,
  shieldCheckmarkOutline,
  storefrontOutline,
  trashOutline,
  // Íconos internos de ion-menu-button / ion-back-button
  menuSharp,
  arrowBackSharp,
  chevronBack,
  chevronForward,
} from 'ionicons/icons';
import { filter } from 'rxjs';

import { AnnouncementsService } from './core/announcements.service';
import { AuthService } from './core/auth.service';
import { ExitConfirmationService } from './core/exit-confirmation.service';
import { COMMON_PAGES, SERVICE_LINKS } from './core/nav';
import { NotificationsService } from './core/notifications.service';
import { OrderNotificationsService } from './core/order-notifications.service';
import { PwaInstallService } from './core/pwa-install.service';
import { PwaUpdateService } from './core/pwa-update.service';
import { REDUCED_MOTION } from './core/reduced-motion';
import { BottomNavComponent } from './shared/bottom-nav.component';
import { InstallButtonComponent } from './shared/install-button.component';

addIcons({
  addOutline,
  bookOutline,
  calculatorOutline,
  callOutline,
  carOutline,
  cartOutline,
  cashOutline,
  closeOutline,
  cubeOutline,
  downloadOutline,
  searchOutline,
  chatbubblesOutline,
  informationCircleOutline,
  lockClosedOutline,
  logInOutline,
  logOutOutline,
  medkitOutline,
  megaphoneOutline,
  notificationsOutline,
  peopleOutline,
  personCircleOutline,
  receiptOutline,
  ribbonOutline,
  settingsOutline,
  shieldCheckmarkOutline,
  storefrontOutline,
  trashOutline,
  // Íconos internos de ion-menu-button / ion-back-button
  menuSharp,
  arrowBackSharp,
  chevronBack,
  chevronForward,
});

interface MenuPage {
  title: string;
  url: string;
  icon: string;
  exact?: boolean;
}

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  imports: [
    IonApp,
    IonMenu,
    IonContent,
    IonMenuToggle,
    IonIcon,
    IonRouterOutlet,
    RouterLink,
    RouterLinkActive,
    BottomNavComponent,
    InstallButtonComponent,
  ],
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly reducedMotion = inject(REDUCED_MOTION);
  readonly pwaInstall = inject(PwaInstallService);
  readonly announcements = inject(AnnouncementsService);
  readonly announcementsUrl = COMMON_PAGES.announcements.url;
  readonly notifications = inject(NotificationsService);
  readonly notificationsUrl = '/notificaciones';

  constructor() {
    inject(ExitConfirmationService);
    inject(OrderNotificationsService);
    inject(PwaUpdateService);
    effect(() => {
      if (this.url() !== this.announcementsUrl) void this.announcements.refreshUnread();
    });
  }

  private readonly router = inject(Router);
  private readonly navigation = toSignal(this.router.events.pipe(filter((event) => event instanceof NavigationEnd)));
  readonly url = computed(() => (this.navigation()?.urlAfterRedirects ?? this.router.url).split(/[?#]/)[0]);
  readonly showInstallButton = computed(
    () =>
      this.pwaInstall.showInstallButton() &&
      !/^\/(?:admin|carrito|tienda\/(?:ave|producto))(?:[/;]|$)/.test(this.url()),
  );
  readonly showBottomNav = computed(() => {
    this.navigation();
    let route: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
    while (route) {
      if (route.data['bottomNav'] === false) return false;
      route = route.firstChild;
    }
    return true;
  });

  readonly menu = computed<{ title: string; pages: MenuPage[] }[]>(() => [
    {
      title: 'Principal',
      pages: [COMMON_PAGES.store, COMMON_PAGES.buyback, COMMON_PAGES.community, COMMON_PAGES.announcements],
    },
    {
      title: 'Conocimiento Avícola',
      pages: [
        COMMON_PAGES.library,
        { title: 'Tips / Bioseguridad', url: '/biblioteca/tips-bioseguridad', icon: 'shield-checkmark-outline' },
        COMMON_PAGES.tools,
      ],
    },
    {
      title: 'Servicios y Soporte',
      pages: SERVICE_LINKS,
    },
    {
      title: 'Empresa',
      pages: [{ title: 'Nosotros', url: '/nosotros', icon: 'information-circle-outline' }, COMMON_PAGES.contact],
    },
    {
      title: 'Perfil',
      pages: this.auth.isLoggedIn()
        ? [
            { title: 'Notificaciones', url: this.notificationsUrl, icon: 'notifications-outline' },
            { title: 'Mi perfil', url: '/perfil', icon: 'person-circle-outline' },
          ]
        : [{ title: 'Ingresar / Registrarse', url: '/login', icon: 'log-in-outline', exact: false }],
    },
  ]);
}
