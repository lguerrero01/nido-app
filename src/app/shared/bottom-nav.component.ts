import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular';

import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { COMMON_PAGES } from '../core/nav';
import { OrderNotificationsService, unreadOrderLabel } from '../core/order-notifications.service';

@Component({
  selector: 'app-bottom-nav',
  imports: [IonIcon, RouterLink],
  template: `
    <nav class="bottom-nav on-dark" aria-label="Navegación inferior">
      @for (item of items(); track item.title) {
        <a
          class="b-nav-item"
          [routerLink]="item.url"
          [class.active]="item.active"
          [attr.aria-current]="item.active ? 'page' : null"
          [attr.aria-label]="item.url === '/perfil' ? profileLabel() : null"
        >
          <span class="b-nav-icon">
            <ion-icon [name]="item.icon" aria-hidden="true" />
            @if (item.url === '/carrito' && cart.count()) {
              @for (feedback of [cart.addFeedback()]; track feedback) {
                <span
                  class="cart-badge"
                  [attr.aria-label]="'Artículos: ' + cart.count()"
                  [animate.enter]="feedback ? 'nido-cart-pulse' : ''"
                >
                  {{ cart.count() }}
                </span>
              }
            }
            @if (item.url === '/perfil' && unreadCount(); as count) {
              <span class="order-notification-badge" aria-hidden="true">{{ count }}</span>
            }
          </span>
          {{ item.title }}
        </a>
      }
    </nav>
  `,
  styles: `
    :host {
      display: block;
      z-index: 1;
    }
    .bottom-nav {
      display: flex;
      align-items: center;
      min-height: calc(62px + var(--ion-safe-area-bottom, 0px));
      padding-bottom: var(--ion-safe-area-bottom, 0px);
      background: var(--nido-dark);
      box-shadow: 0 -2px 10px var(--nido-shadow-black);
    }
    .b-nav-item {
      flex: 1;
      min-width: 0;
      min-height: 48px;
      display: grid;
      place-content: center;
      justify-items: center;
      color: var(--nido-muted-on-dark);
      text-align: center;
      text-decoration: none;
      font-size: 0.75rem;
      font-weight: 700;
      line-height: 1.2;
    }
    .b-nav-item.active,
    .b-nav-item:hover {
      color: var(--nido-cream);
    }
    .b-nav-item:focus-visible {
      outline-offset: -3px;
    }
    .b-nav-icon {
      position: relative;
      font-size: 1.25rem;
      margin-bottom: 2px;
      padding: 3px 10px;
      border-radius: 999px;
    }
    .active .b-nav-icon {
      background: var(--nido-cream);
      color: var(--nido-wine);
    }
    ion-icon {
      display: block;
    }
    .cart-badge,
    .order-notification-badge {
      position: absolute;
      top: -5px;
      left: 75%;
    }
  `,
})
export class BottomNavComponent {
  private readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  protected readonly unreadCount = inject(OrderNotificationsService).unreadCount;
  protected readonly profileLabel = computed(() => unreadOrderLabel('Perfil', this.unreadCount()));
  readonly url = input.required<string>();

  protected readonly items = computed(() => {
    const url = this.url();
    const loggedIn = this.auth.isLoggedIn();
    const items: { title: string; url: string; icon: string; match: string[] }[] = [
      { ...COMMON_PAGES.store, title: 'Inicio', icon: 'home-outline', match: [COMMON_PAGES.store.url] },
      { ...COMMON_PAGES.library, match: [COMMON_PAGES.library.url, '/articulo'] },
      { ...COMMON_PAGES.tools, match: [COMMON_PAGES.tools.url] },
      { title: 'Carrito', url: '/carrito', icon: 'cart-outline', match: ['/carrito'] },
      {
        title: 'Perfil',
        url: loggedIn ? '/perfil' : '/login',
        icon: 'person-circle-outline',
        match: loggedIn ? ['/perfil', '/membresia', '/pedidos', '/notificaciones'] : ['/login', '/registro'],
      },
    ];
    return items.map((item) => ({
      ...item,
      active: item.match.some((prefix) => url === prefix || url.startsWith(prefix + '/')),
    }));
  });
}
