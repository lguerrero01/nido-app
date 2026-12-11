import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ActionSheetController, IonButton, IonIcon } from '@ionic/angular';

import { AuthService } from '../../core/auth.service';
import { communityError, CommunityService, feedPage, type Message } from '../../core/community.service';
import { loginUrl } from '../../core/guards';
import { ToastService } from '../../core/toast.service';
import { textError } from '../../core/validation';
import { RelativeDatePipe } from '../../shared/community-ui';
import { initials } from '../../shared/initials';
import { SkeletonComponent } from '../../shared/skeleton.component';

@Component({
  selector: 'app-community-feed',
  imports: [FormsModule, IonButton, IonIcon, RelativeDatePipe, RouterLink, SkeletonComponent],
  templateUrl: './community-feed.component.html',
  styleUrl: '../../shared/community.scss',
})
export class CommunityFeedComponent {
  protected draftError(): string | null {
    return textError(this.draft(), this.postId() ? 1000 : 2000, this.postId() ? 1 : 3);
  }

  protected readonly initials = initials;
  private readonly actionSheet = inject(ActionSheetController);
  private readonly community = inject(CommunityService);
  private readonly toast = inject(ToastService);
  protected readonly auth = inject(AuthService);
  protected readonly login = loginUrl(inject(Router), '/comunidad');
  readonly postId = input<string>();
  readonly focusPost = input<string>();
  protected readonly draft = signal('');
  protected readonly busy = signal(false);
  protected readonly openThreads = linkedSignal(() => {
    const focus = this.focusPost();
    return new Set(focus ? [focus] : []);
  });
  protected readonly type = computed(() => (this.postId() ? 'comment' : 'post'));

  protected readonly initial = resource({
    params: () => ({ postId: this.postId(), focusPost: this.focusPost() }),
    loader: async ({ params }) => feedPage(await this.community.messages(params.postId, undefined, params.focusPost)),
  });
  protected readonly page = linkedSignal(() => (this.initial.hasValue() ? this.initial.value() : feedPage([])));

  refresh(): void {
    this.initial.reload();
  }

  protected toggleComments(id: string): void {
    const threads = new Set(this.openThreads());
    if (!threads.delete(id)) threads.add(id);
    this.openThreads.set(threads);
  }

  protected async messageActions(id: string): Promise<void> {
    const menu = await this.actionSheet.create({
      header: this.postId() ? 'Opciones del comentario' : 'Opciones de la publicación',
      buttons: [
        { text: 'Reportar', role: 'report' },
        { text: 'Cancelar', role: 'cancel' },
      ],
    });
    await menu.present();
    if ((await menu.onDidDismiss()).role === 'report') await this.community.report(this.type(), id);
  }

  protected async loadMore(): Promise<void> {
    const { rows, hasMore, cursor } = this.page();
    if (!hasMore) return;
    await this.run('No se pudo cargar más contenido.', async () => {
      const next = feedPage(await this.community.messages(this.postId(), cursor));
      this.page.set({ ...next, rows: [...rows, ...next.rows] });
    });
  }

  protected async publish(): Promise<void> {
    const body = this.draft().trim();
    if (this.initial.isLoading() || this.draftError() || !this.auth.isLoggedIn()) return;
    await this.run('No se pudo publicar. Intenta de nuevo.', async () => {
      await this.community.publish(body, this.postId());
      this.draft.set('');
      this.initial.reload();
      await this.toast.show(this.postId() ? 'Comentario publicado.' : 'Publicación compartida.');
    });
  }

  protected async remove(message: Message): Promise<void> {
    const prompt = this.postId()
      ? '¿Quieres borrar tu comentario?'
      : '¿Quieres borrar tu publicación y todos sus comentarios?';
    await this.run('No se pudo borrar el contenido.', async () => {
      if (!(await this.community.confirmDelete(prompt))) return;
      await this.community.manage(this.type(), message.id, 'delete');
      this.page.update((page) => ({ ...page, rows: page.rows.filter((row) => row.id !== message.id) }));
    });
  }

  private async run(fallback: string, action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await action();
    } catch (error) {
      await this.toast.show(communityError(error, fallback));
    } finally {
      this.busy.set(false);
    }
  }
}
