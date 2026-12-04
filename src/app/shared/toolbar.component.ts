import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonBackButton, IonButton, IonIcon, IonMenuButton, IonToolbar } from '@ionic/angular';

import { CartService } from '../core/cart.service';
import { CurrencyService } from '../core/currency.service';

@Component({
  selector: 'app-toolbar',
  imports: [IonToolbar, IonMenuButton, IonBackButton, IonButton, IonIcon, RouterLink],
  template: `
    <ion-toolbar>
      @let rateLabel = exchange.rateLabel();
      <div class="header-row on-dark">
        <div class="identity" [class.with-back]="back()">
          @if (back()) {
            <ion-back-button [defaultHref]="back()" text="" aria-label="Volver" />
            <span class="page-title" [title]="title()">{{ title() }}</span>
          } @else {
            <a class="logo-box" routerLink="/tienda" aria-label="Nido Avicultura, ir a la tienda">
              <span class="logo-icon">
                <svg width="26" height="26" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                  <path
                    d="M12 38C12 48 21 54 32 54C43 54 52 48 52 38"
                    stroke="var(--nido-brown)"
                    stroke-width="5"
                    stroke-linecap="round"
                  />
                  <path d="M16 43C22 47 42 47 48 43" stroke="var(--nido-orange)" stroke-width="4" stroke-linecap="round" />
                  <ellipse cx="26" cy="30" rx="8" ry="11" transform="rotate(-12 26 30)" fill="var(--nido-red)" />
                  <ellipse cx="39" cy="31" rx="7.5" ry="10.5" transform="rotate(14 39 31)" fill="var(--nido-wine)" />
                </svg>
              </span>
              <span><strong>Nido</strong><small>AVICULTURA</small></span>
            </a>
          }
        </div>
        <div class="header-actions">
          <button
            type="button"
            class="rate-pill"
            (click)="exchange.toggle()"
            [disabled]="!rateLabel"
            [attr.aria-label]="
              !rateLabel
                ? 'Tasa BCV no disponible'
                : 'BCV ' +
                  rateLabel +
                  '. Cambiar precios a ' +
                  (exchange.currency() === 'USD' ? 'bolívares' : 'dólares')
            "
          >
            <small>BCV</small>
            <strong>{{ rateLabel ?? '—' }}</strong>
          </button>
          <ion-button
            class="cart"
            fill="clear"
            routerLink="/carrito"
            [attr.aria-label]="cart.count() ? 'Carrito, artículos: ' + cart.count() : 'Carrito'"
          >
            <ion-icon slot="icon-only" name="cart-outline" />
            @if (cart.count()) {
              <span class="cart-badge" aria-hidden="true">{{ cart.count() }}</span>
            }
          </ion-button>
          <ion-menu-button menu="nido-menu" aria-label="Abrir menú" />
        </div>
      </div>
    </ion-toolbar>
  `,
  styles: `
    ion-toolbar {
      --color: white;
      --min-height: 68px;
      box-shadow: 0 3px 12px rgba(63, 22, 10, 0.28);
    }
    .header-row,
    .header-actions,
    .logo-box,
    .with-back {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .header-row {
      justify-content: space-between;
      padding: 2px 12px;
      min-height: 68px;
    }
    .identity {
      min-width: 0;
    }
    .logo-box {
      min-height: 44px;
      width: fit-content;
      text-decoration: none;
      color: var(--nido-cream);
    }
    .logo-icon {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      border-radius: 11px;
      background: var(--nido-cream);
      box-shadow: 0 2px 6px var(--nido-shadow-black);
    }
    .logo-box strong,
    .logo-box small {
      display: block;
      line-height: 1;
    }
    .logo-box strong {
      font:
        700 1.45rem/1 Rubik,
        sans-serif;
    }
    .logo-box small {
      font-size: 0.62rem;
      letter-spacing: 0.06em;
      margin-top: 3px;
    }
    .page-title {
      display: block;
      font-size: 0.75rem;
      font-weight: 700;
      line-height: 1.1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .with-back .page-title {
      font:
        500 clamp(0.85rem, 3vw, 1.1rem)/1.2 Rubik,
        sans-serif;
    }
    .header-actions {
      gap: 4px;
      flex-shrink: 0;
    }
    .rate-pill {
      min-height: 44px;
      min-width: 58px;
      padding: 4px 6px;
      border-radius: 8px;
      background: #3f160a8c;
      border: 1px solid #f9dbcf59;
      color: white;
      cursor: pointer;
    }
    .rate-pill:disabled {
      cursor: default;
    }
    .rate-pill small {
      display: block;
      color: var(--nido-cream);
      font-size: 0.65rem;
    }
    .rate-pill strong {
      font-size: 0.78rem;
    }
    .cart {
      position: relative;
      --color: white;
      --padding-start: 0;
      --padding-end: 0;
      width: 44px;
      margin: 0;
    }
    .cart-badge {
      position: absolute;
      top: 1px;
      right: 0;
    }
    ion-menu-button,
    ion-back-button {
      width: 44px;
      height: 44px;
      min-width: 44px;
      --color: white;
    }
    ion-menu-button {
      position: relative;
      isolation: isolate;
    }
    ion-menu-button::before {
      content: '';
      position: absolute;
      inset: 2px;
      z-index: -1;
      border-radius: 10px;
      background: var(--nido-red);
      box-shadow: 0 2px 6px var(--nido-shadow-black);
      pointer-events: none;
    }
  `,
})
export class ToolbarComponent {
  readonly title = input('Nido');
  readonly back = input<string>();
  readonly cart = inject(CartService);
  readonly exchange = inject(CurrencyService);
}
