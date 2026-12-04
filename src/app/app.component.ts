import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import {
  IonApp,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonMenu,
  IonMenuToggle,
  IonNote,
  IonRouterOutlet,
  IonSplitPane,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  addOutline,
  bookOutline,
  calculatorOutline,
  carOutline,
  cartOutline,
  chatbubblesOutline,
  informationCircleOutline,
  lockClosedOutline,
  logInOutline,
  logOutOutline,
  medkitOutline,
  peopleOutline,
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

import { AuthService } from './core/auth.service';
import { SERVICES } from './core/models';

addIcons({
  addOutline,
  bookOutline,
  calculatorOutline,
  carOutline,
  cartOutline,
  chatbubblesOutline,
  informationCircleOutline,
  lockClosedOutline,
  logInOutline,
  logOutOutline,
  medkitOutline,
  peopleOutline,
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

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  imports: [
    IonApp,
    IonSplitPane,
    IonMenu,
    IonContent,
    IonList,
    IonListHeader,
    IonNote,
    IonMenuToggle,
    IonItem,
    IonIcon,
    IonLabel,
    IonRouterOutlet,
    RouterLink,
    RouterLinkActive,
  ],
})
export class AppComponent {
  readonly auth = inject(AuthService);

  readonly menu = [
    { title: 'Tienda', url: '/tienda', icon: 'storefront-outline' },
    { title: 'Biblioteca', url: '/biblioteca', icon: 'book-outline' },
    { title: 'Herramientas', url: '/herramientas', icon: 'calculator-outline' },
    { title: 'Tips / Bioseguridad', url: '/biblioteca/tips-bioseguridad', icon: 'shield-checkmark-outline' },
    ...Object.entries(SERVICES).map(([type, s]) => ({ title: s.title, url: `/servicios/${type}`, icon: s.icon })),
    { title: 'Membresía', url: '/membresia', icon: 'ribbon-outline' },
    { title: 'Nosotros', url: '/nosotros', icon: 'information-circle-outline' },
  ];
}
