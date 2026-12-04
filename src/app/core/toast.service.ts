import { inject, Injectable } from '@angular/core';
import { ToastController } from '@ionic/angular';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly controller = inject(ToastController);

  async show(message: string, duration = 1500): Promise<void> {
    const toast = await this.controller.create({ message, duration, position: 'top' });
    await toast.present();
  }
}
