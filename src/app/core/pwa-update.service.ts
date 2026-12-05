import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { ToastController } from '@ionic/angular';
import { exhaustMap, filter } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PwaUpdateService {
  private readonly document = inject(DOCUMENT);
  private readonly toasts = inject(ToastController);

  constructor() {
    const updates = inject(SwUpdate);
    if (!updates.isEnabled) return;

    updates.versionUpdates
      .pipe(
        filter((event) => event.type === 'VERSION_READY'),
        exhaustMap(() => this.showUpdate()),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  private async showUpdate(): Promise<void> {
    const toast = await this.toasts.create({
      message: 'Hay una nueva versión de Nido.',
      position: 'top',
      color: 'primary',
      buttons: [
        { text: 'Actualizar', handler: () => this.document.location.reload() },
        { text: 'Cerrar', role: 'cancel' },
      ],
    });
    await toast.present();
    await toast.onDidDismiss();
  }
}
