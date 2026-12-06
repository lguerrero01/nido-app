import { computed, inject, Injectable, signal } from '@angular/core';

import { CatalogService } from './catalog.service';

export type Currency = 'USD' | 'BS';

const RATE_STORAGE_KEY = 'nido-toolbar-rate';
const STORAGE_KEY = 'nido-currency';
const bolivars = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dollars = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

@Injectable({ providedIn: 'root' })
export class CurrencyService {
  private readonly catalog = inject(CatalogService);
  private readonly exchangeRate = signal<number | null>(null);
  private readonly exchangeUsdt = signal<number | null>(null);
  private readonly ratePreference = signal(this.readStorage(RATE_STORAGE_KEY) === 'USDT');
  private readonly ratePending = signal(true);
  private readonly preference = signal<Currency>(this.readPreference());

  readonly rateLoading = this.ratePending.asReadonly();
  readonly rate = this.exchangeRate.asReadonly();
  readonly usdtRate = this.exchangeUsdt.asReadonly();
  readonly showingUsdt = computed(() => this.usdtRate() !== null && this.ratePreference());
  readonly rateLabel = computed(() => {
    const rate = this.showingUsdt() ? this.usdtRate() : this.rate();
    return rate === null ? null : this.formatBs(rate);
  });
  readonly currency = this.preference.asReadonly();
  readonly displayCurrency = computed(() => (this.rate() === null ? 'USD' : this.currency()));

  constructor() {
    void this.catalog
      .todayRate()
      .then((rate) => {
        if (rate && Number.isFinite(rate.usd_to_ves) && rate.usd_to_ves > 0) this.exchangeRate.set(rate.usd_to_ves);
        const usdt = rate?.usdt_rate;
        if (usdt != null && Number.isFinite(usdt) && usdt > 0) this.exchangeUsdt.set(usdt);
      })
      .catch(() => {
        // La tasa queda sin calcular si falla la consulta.
      })
      .finally(() => this.ratePending.set(false));
  }

  toggleRate(): void {
    if (this.usdtRate() === null) return;
    this.ratePreference.update((enabled) => !enabled);
    try {
      localStorage.setItem(RATE_STORAGE_KEY, this.ratePreference() ? 'USDT' : 'BCV');
    } catch {
      // La preferencia sigue disponible durante esta sesión.
    }
  }

  set(currency: Currency): void {
    this.preference.set(currency);
    try {
      localStorage.setItem(STORAGE_KEY, currency);
    } catch {
      // La preferencia sigue disponible durante esta sesión.
    }
  }

  formatBs(amount: number): string {
    return 'Bs. ' + bolivars.format(amount);
  }

  formatUsd(amount: number): string {
    return '$ ' + dollars.format(amount);
  }

  private readPreference(): Currency {
    return this.readStorage(STORAGE_KEY) === 'BS' ? 'BS' : 'USD';
  }

  private readStorage(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
}
