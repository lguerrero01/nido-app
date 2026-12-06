import { DestroyRef, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { AlertController, Platform } from '@ionic/angular';

import { AuthService } from './auth.service';

const BACK_GUARD = 'nidoExitGuard';

@Injectable({ providedIn: 'root' })
export class ExitConfirmationService {
  private readonly alerts = inject(AlertController);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private confirming = false;

  constructor() {
    const destroy = inject(DestroyRef);
    if (Capacitor.isNativePlatform()) {
      if (Capacitor.getPlatform() !== 'android') return;
      let canGoBack = false;
      // Capacitor también emite el evento que Ionic usa para cerrar los overlays.
      const listener = App.addListener('backButton', (event) => {
        canGoBack = event.canGoBack;
      });
      const back = inject(Platform).backButton.subscribeWithPriority(1, () => {
        if (this.isRoot() || !canGoBack) {
          void this.confirm('¿Salir de Nido?', 'Salir').then((accepted) => {
            if (accepted) void App.exitApp();
          });
        } else {
          history.back();
        }
      });
      destroy.onDestroy(() => {
        back.unsubscribe();
        void listener.then((handle) => handle.remove());
      });
      return;
    }

    const standalone = window.matchMedia('(display-mode: standalone)');
    const browser = navigator as Navigator & { standalone?: boolean };
    const isInstalled = () => standalone.matches || browser.standalone === true;
    const arm = () => {
      if (!isInstalled() || !this.isRoot() || history.state?.[BACK_GUARD] === 'guard') return;
      history.replaceState({ ...history.state, [BACK_GUARD]: 'base' }, '');
      history.pushState({ ...history.state, [BACK_GUARD]: 'guard' }, '');
    };
    arm();
    this.router.events.pipe(takeUntilDestroyed(destroy)).subscribe((event) => {
      if (event instanceof NavigationEnd && this.router.currentNavigation()?.trigger === 'imperative') arm();
    });

    const controller = new AbortController();
    destroy.onDestroy(() => controller.abort());
    window.addEventListener(
      'popstate',
      (event) => {
        if (!isInstalled() || event.state?.[BACK_GUARD] !== 'base' || !this.isRoot()) return;
        const baseUrl = location.href;
        void this.confirm('¿Salir de Nido?', 'Salir').then((accepted) => {
          if (location.href !== baseUrl || history.state?.[BACK_GUARD] !== 'base') return;
          if (accepted) history.back();
          else history.forward();
        });
      },
      { signal: controller.signal },
    );
  }

  async signOut(): Promise<void> {
    if (await this.confirm('¿Cerrar sesión?', 'Cerrar sesión')) await this.auth.signOut();
  }

  private isRoot(): boolean {
    return this.router.url.split(/[?#]/)[0] === '/tienda';
  }

  private async confirm(header: string, action: string): Promise<boolean> {
    if (this.confirming) return false;
    this.confirming = true;
    try {
      const alert = await this.alerts.create({
        header,
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          { text: action, role: 'confirm' },
        ],
      });
      await alert.present();
      return (await alert.onDidDismiss()).role === 'confirm';
    } finally {
      this.confirming = false;
    }
  }
}
