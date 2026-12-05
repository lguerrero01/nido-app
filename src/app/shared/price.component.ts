import { Component, computed, inject, input } from '@angular/core';

import { CurrencyService } from '../core/currency.service';

@Component({
  selector: 'app-price',
  template: `
    <span class="price-main">{{ primary() }}</span>
    @if (secondary(); as value) {
      <span class="price-sub">{{ value }}</span>
    }
  `,
  styles: `
    :host {
      display: inline-grid;
      line-height: 1.25;
      overflow-wrap: anywhere;
    }
    .price-main,
    .price-sub {
      text-decoration: var(--nido-price-decoration, none);
    }
    .price-main {
      color: var(--nido-price-main, var(--nido-wine));
      font-size: 0.98rem;
      font-weight: 800;
    }
    .price-sub {
      color: var(--nido-price-sub, var(--nido-terracotta));
      font-size: 0.75rem;
      font-weight: 700;
    }
  `,
})
export class PriceComponent {
  private readonly exchange = inject(CurrencyService);
  readonly usd = input.required<number>();
  readonly bs = input<number | null>();

  private readonly dollars = computed(() => this.exchange.formatUsd(this.usd()));
  private readonly bolivars = computed(() => {
    const saved = this.bs();
    if (saved !== undefined) return saved === null ? null : this.exchange.formatBs(saved);
    const rate = this.exchange.rate();
    return rate === null ? null : this.exchange.formatBs(this.usd() * rate);
  });
  private readonly showBsFirst = computed(() => this.bolivars() !== null && this.exchange.currency() === 'BS');
  protected readonly primary = computed(() => (this.showBsFirst() ? this.bolivars() : this.dollars()));
  protected readonly secondary = computed(() => (this.showBsFirst() ? this.dollars() : this.bolivars()));
}
