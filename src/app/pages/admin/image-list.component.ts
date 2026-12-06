import { Component, computed, inject, input, model, output, signal } from '@angular/core';
import { IonButton, IonIcon, IonText } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { imageOutline, trashOutline } from 'ionicons/icons';

import { AdminService } from '../../core/admin.service';

addIcons({ imageOutline, trashOutline });

@Component({
  selector: 'app-image-list',
  imports: [IonButton, IonIcon, IonText],
  template: `
    <h3 class="nido-section-title">{{ label() }}</h3>
    <p class="nido-image-hint">
      {{ wide() ? 'Recomendado: 1600 × 900 px (16:9)' : 'Recomendado: 1080 × 1080 px (cuadrada)' }}
    </p>
    @if (!images().length) {
      <p class="nido-empty">{{ emptyMessage() }}</p>
    }
    <div class="photos" [class.nido-wide-photos]="wide()">
      @for (url of images(); track $index; let i = $index) {
        <div class="photo">
          <img [src]="url" [alt]="'Foto ' + (i + 1) + ' de ' + subject()" loading="lazy" decoding="async" />
          <ion-button
            fill="clear"
            color="tertiary"
            [attr.aria-label]="'Quitar foto ' + (i + 1)"
            [disabled]="disabled()"
            (click)="removeImage(i)"
          >
            <ion-icon slot="icon-only" name="trash-outline" aria-hidden="true" />
          </ion-button>
        </div>
      }
    </div>
    <input #file type="file" accept="image/*" [multiple]="multiple()" hidden (change)="upload(file)" />
    <ion-button
      fill="outline"
      [disabled]="disabled() || uploading() || (!multiple() && images().length > 0)"
      (click)="file.click()"
    >
      <ion-icon slot="start" name="image-outline" />{{
        uploading() ? 'Subiendo…' : multiple() ? 'Agregar fotos' : 'Agregar foto'
      }}
    </ion-button>

    @if (error()) {
      <ion-text color="danger"
        ><p role="alert">{{ error() }}</p></ion-text
      >
    }
  `,
  styles: `
    .photos {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 8px;
    }
    .photo {
      position: relative;
    }
    .photo img {
      display: block;
      width: 112px;
      aspect-ratio: 1;
      object-fit: cover;
      object-position: center;
      border-radius: var(--nido-radius);
      box-shadow: var(--nido-shadow-md);
    }
    .nido-wide-photos img {
      aspect-ratio: 16 / 9;
    }
    .nido-image-hint {
      color: var(--nido-brown);
      font-size: 0.85rem;
    }
    .photo ion-button {
      position: absolute;
      top: 4px;
      right: 4px;
      margin: 0;
      --border-radius: 50%;
      --background: rgba(var(--ion-background-color-rgb), 0.92);
    }
  `,
})
export class ImageListComponent {
  private readonly admin = inject(AdminService);
  readonly folder = input.required<string>();
  readonly wide = computed(() => ['library', 'banners', 'announcements'].includes(this.folder()));
  readonly multiple = input(true);
  readonly disabled = input(false);
  readonly label = input('Fotos');
  readonly subject = input('la lista');
  readonly emptyMessage = input('Todavía no hay fotos. Puedes agregar una desde aquí.');
  readonly images = model<string[]>([]);
  readonly uploadingChange = output<boolean>();
  readonly uploading = signal(false);
  readonly error = signal('');
  async upload(input: HTMLInputElement): Promise<void> {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length || this.disabled() || this.uploading()) return;
    const selected = this.multiple() ? files : files.slice(0, 1);
    if (selected.some((file) => !file.type.startsWith('image/') || file.size === 0)) {
      this.error.set('Selecciona archivos de imagen válidos.');
      return;
    }
    this.uploading.set(true);
    this.uploadingChange.emit(true);
    this.error.set('');
    try {
      const results = await Promise.allSettled(selected.map((file) => this.admin.uploadImage(this.folder(), file)));
      const urls = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
      if (urls.length) this.images.update((current) => (this.multiple() ? [...current, ...urls] : urls));
      const failed = results.length - urls.length;
      if (failed) {
        this.error.set(
          failed === 1
            ? 'No se pudo subir 1 foto. Intenta de nuevo.'
            : `No se pudieron subir ${failed} fotos. Intenta de nuevo.`,
        );
      }
    } finally {
      this.uploading.set(false);
      this.uploadingChange.emit(false);
    }
  }

  // El archivo queda en el bucket: solo se quita de la lista.
  removeImage(index: number): void {
    this.images.update((current) => current.filter((_, position) => position !== index));
  }
}
