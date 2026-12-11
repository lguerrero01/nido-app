import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonBackButton, IonMenuButton, IonToolbar } from '@ionic/angular';

import { CurrencyService } from '../core/currency.service';

import { SkeletonComponent } from './skeleton.component';

@Component({
  selector: 'app-toolbar',
  imports: [IonToolbar, IonMenuButton, IonBackButton, RouterLink, SkeletonComponent],
  template: `
    <ion-toolbar>
      @let rateLabel = exchange.rateLabel();
      @let rateName = exchange.showingUsdt() ? 'USDT' : 'BCV';
      <div class="header-row on-dark">
        <div class="identity" [class.with-back]="back()">
          @if (back()) {
            <ion-back-button [defaultHref]="back()" text="" aria-label="Volver" />
            <span class="page-title" [title]="title()">{{ title() }}</span>
          } @else {
            <a class="logo-box" routerLink="/tienda" aria-label="Nido, ir a la tienda">
              <span class="logo-icon">
                <img src="assets/brand/isotipo-vino-128.png" alt="" width="30" height="30" />
              </span>
              <span><strong>Nido</strong><small>El ecosistema del avicultor</small></span>
            </a>
          }
        </div>
        <div class="header-actions">
          @if (exchange.rateLoading()) {
            <div class="rate-pill"><small>BCV</small><app-skeleton label="Cargando tasa BCV" /></div>
          } @else {
            <button
              type="button"
              class="rate-pill"
              (click)="exchange.toggleRate()"
              [disabled]="exchange.usdtRate() === null"
              [attr.aria-label]="
                !rateLabel
                  ? 'Tasa BCV no disponible'
                  : rateName +
                    ' ' +
                    rateLabel +
                    (exchange.usdtRate() === null ? '' : '. Mostrar tasa ' + (exchange.showingUsdt() ? 'BCV' : 'USDT'))
              "
            >
              <small>{{ rateName }}</small>
              <strong>{{ rateLabel ?? '—' }}</strong>
            </button>
          }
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
      flex: 1;
      min-width: 0;
      container-type: inline-size;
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
      white-space: nowrap;
      margin-top: 3px;
    }
    @media (width < 380px) {
      @container (width < 170px) {
        .logo-box small {
          display: none;
        }
      }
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
    div.rate-pill {
      display: grid;
      align-content: center;
      text-align: center;
      cursor: default;
      --nido-skeleton-line-height: 12px;
      --nido-skeleton-line-width: 100%;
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
    ion-menu-button,
    ion-back-button {
      width: 44px;
      height: 44px;
      min-width: 44px;
      --color: white;
    }
  `,
})
export class ToolbarComponent {
  readonly title = input('Nido');
  readonly back = input<string>();
  readonly exchange = inject(CurrencyService);
}
