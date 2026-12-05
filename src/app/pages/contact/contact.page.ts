import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonIcon } from '@ionic/angular';

import { CONTACT } from '../../core/contact';
import { COMMON_PAGES, SERVICE_LINKS } from '../../core/nav';
import { ToolbarComponent } from '../../shared/toolbar.component';

@Component({
  selector: 'app-contact',
  imports: [IonContent, IonHeader, IonIcon, RouterLink, ToolbarComponent],
  template: `
    <ion-header><app-toolbar [title]="title" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow">
        <h1 class="nido-section-title">{{ title }}</h1>
        <dl class="nido-card contact-details">
          @for (channel of channels; track channel.label) {
            <div>
              <dt>{{ channel.label }}</dt>
              <dd>
                @if (channel.url) {
                  <a [href]="channel.url">{{ channel.value }}</a>
                } @else {
                  {{ channel.value || 'Por confirmar' }}
                }
              </dd>
            </div>
          }
        </dl>
        <h2 class="nido-section-title">Servicios y Soporte</h2>
        <nav class="service-links" aria-label="Servicios y Soporte">
          @for (service of services; track service.url) {
            <a class="nido-card" [routerLink]="service.url">
              <ion-icon [name]="service.icon" aria-hidden="true" />
              {{ service.title }}
            </a>
          }
        </nav>
      </main>
    </ion-content>
  `,
  styles: `
    .contact-details,
    .service-links {
      display: grid;
      gap: 12px;
    }
    .contact-details dt {
      font-weight: 800;
    }
    .contact-details dd {
      margin: 4px 0 0;
      overflow-wrap: anywhere;
    }
    .contact-details a,
    .service-links a {
      color: var(--nido-wine);
    }
    .service-links a {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 0;
      text-decoration: none;
    }
  `,
})
export class ContactPage {
  readonly title = COMMON_PAGES.contact.title;
  readonly channels = [
    { label: 'WhatsApp', value: CONTACT.whatsapp, url: CONTACT.whatsapp && `https://wa.me/${CONTACT.whatsapp}` },
    { label: 'Correo', value: CONTACT.email, url: CONTACT.email && `mailto:${CONTACT.email}` },
    {
      label: 'Instagram',
      value: CONTACT.instagram && `@${CONTACT.instagram}`,
      url: CONTACT.instagram && `https://www.instagram.com/${CONTACT.instagram}/`,
    },
    { label: 'Dirección', value: CONTACT.address },
  ];
  readonly services = SERVICE_LINKS;
}
