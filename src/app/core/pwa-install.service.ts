import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';

interface InstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const IOS_DISMISSED_KEY = 'nido.pwa.ios-install-dismissed';

@Injectable({ providedIn: 'root' })
export class PwaInstallService {
  private readonly installed = signal(false);
  private readonly promptEvent = signal<InstallPromptEvent | null>(null);
  private readonly iosHint = signal(false);

  readonly canInstall = computed(() => !this.installed() && this.promptEvent() !== null);
  readonly showIosHint = computed(() => !this.installed() && this.iosHint());

  constructor() {
    if (Capacitor.isNativePlatform()) return;

    const controller = new AbortController();
    const options = { signal: controller.signal };
    inject(DestroyRef).onDestroy(() => controller.abort());

    const standalone = window.matchMedia('(display-mode: standalone)');
    const browser = window.navigator as Navigator & { standalone?: boolean };
    const updateInstalled = () => {
      this.installed.set(standalone.matches || browser.standalone === true);
    };
    updateInstalled();
    standalone.addEventListener('change', updateInstalled, options);
    window.addEventListener(
      'appinstalled',
      () => {
        this.installed.set(true);
        this.promptEvent.set(null);
      },
      options,
    );
    window.addEventListener(
      'beforeinstallprompt',
      (event) => {
        if (this.installed()) return;
        event.preventDefault();
        this.promptEvent.set(event as InstallPromptEvent);
      },
      options,
    );

    const isIos =
      /iPad|iPhone|iPod/.test(browser.userAgent) || (browser.platform === 'MacIntel' && browser.maxTouchPoints > 1);
    const isSafari =
      /Version\/.*Safari\//.test(browser.userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(browser.userAgent);
    if (isIos && isSafari) {
      try {
        this.iosHint.set(localStorage.getItem(IOS_DISMISSED_KEY) !== '1');
      } catch {
        this.iosHint.set(true);
      }
    }
  }

  async install(): Promise<void> {
    const event = this.promptEvent();
    if (!event || this.installed()) return;

    this.promptEvent.set(null);
    try {
      const { outcome } = await event.prompt();
      if (outcome === 'accepted') this.installed.set(true);
    } catch {
      // El navegador puede invalidar el evento antes de mostrar el diálogo.
    }
  }

  dismissIosHint(): void {
    this.iosHint.set(false);
    try {
      localStorage.setItem(IOS_DISMISSED_KEY, '1');
    } catch {
      // El aviso queda oculto durante esta sesión si el almacenamiento está bloqueado.
    }
  }
}
