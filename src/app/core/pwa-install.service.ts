import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';

interface InstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const INSTALL_DISMISSED_KEY = 'nido.pwa.install-dismissed';

@Injectable({ providedIn: 'root' })
export class PwaInstallService {
  private readonly installed = signal(false);
  private readonly promptEvent = signal<InstallPromptEvent | null>(null);
  private readonly iosHint = signal(false);
  private readonly iosHintOpen = signal(false);
  private readonly buttonDismissed = signal(false);

  readonly canInstall = computed(() => !this.installed() && this.promptEvent() !== null);
  readonly showIosHint = computed(() => !this.installed() && this.iosHint());
  readonly showIosInstructions = computed(() => this.showIosHint() && this.iosHintOpen());
  readonly installAvailable = computed(() => this.canInstall() || this.showIosHint());
  readonly showInstallButton = computed(() => this.installAvailable() && !this.buttonDismissed());

  constructor() {
    if (Capacitor.isNativePlatform()) return;

    const controller = new AbortController();
    const options = { signal: controller.signal };
    inject(DestroyRef).onDestroy(() => controller.abort());

    try {
      this.buttonDismissed.set(localStorage.getItem(INSTALL_DISMISSED_KEY) === 'true');
    } catch {
      // El botón sigue disponible si el almacenamiento está bloqueado.
    }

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
    this.iosHint.set(isIos && isSafari);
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

  requestInstall(): void {
    if (this.canInstall()) void this.install();
    else if (this.showIosHint()) this.iosHintOpen.set(true);
  }

  dismissIosHint(): void {
    this.iosHintOpen.set(false);
  }

  dismissInstallButton(): void {
    this.dismissIosHint();
    this.buttonDismissed.set(true);
    try {
      localStorage.setItem(INSTALL_DISMISSED_KEY, 'true');
    } catch {
      // El botón queda oculto durante esta sesión si el almacenamiento está bloqueado.
    }
  }
}
