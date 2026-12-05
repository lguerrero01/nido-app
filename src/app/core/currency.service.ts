import { computed, inject, Injectable, signal } from '@angular/core';

import { CatalogService } from './catalog.service';

export type Currency = 'USD' | 'BS';

const STORAGE_KEY = 'nido-currency';
const bolivars = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dollars = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

@Injectable({ providedIn: 'root' })
export class CurrencyService {
  private readonly catalog = inject(CatalogService);
  private readonly exchangeRate = signal<number | null>(null);
  private readonly ratePending = signal(true);
  private readonly preference = signal<Currency>(this.readPreference());

  readonly rateLoading = this.ratePending.asReadonly();
  readonly rate = this.exchangeRate.asReadonly();
  readonly rateLabel = computed(() => {
    const rate = this.rate();
    return rate === null ? null : this.formatBs(rate);
  });
  readonly currency = this.preference.asReadonly();
  readonly displayCurrency = computed(() => (this.rate() === null ? 'USD' : this.currency()));

  constructor() {
    void this.catalog
      .todayRate()
      .then((rate) => {
        if (rate !== null && Number.isFinite(rate) && rate > 0) this.exchangeRate.set(rate);
      })
      .catch(() => {
        // La tasa queda sin calcular si falla la consulta.
      })
      .finally(() => this.ratePending.set(false));
  }

  set(currency: Currency): void {
    this.preference.set(currency);
    try {
      localStorage.setItem(STORAGE_KEY, currency);
    } catch {
      // La preferencia sigue disponible durante esta sesión.
    }
  }

  toggle(): void {
    this.set(this.currency() === 'USD' ? 'BS' : 'USD');
  }

  formatBs(amount: number): string {
    return 'Bs. ' + bolivars.format(amount);
  }

  formatUsd(amount: number): string {
    return '$ ' + dollars.format(amount);
  }

  private readPreference(): Currency {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'BS' ? 'BS' : 'USD';
    } catch {
      return 'USD';
    }
  }
}
