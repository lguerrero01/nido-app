import { DatePipe } from '@angular/common';
import { Component, inject, linkedSignal, resource, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonTextarea } from '@ionic/angular';
import { map } from 'rxjs';

import { AdminService } from '../../core/admin.service';
import { AuthService } from '../../core/auth.service';
import type { ServiceRequest } from '../../core/models';
import { customerName, serviceTitle } from '../../core/models';
import { ServiceRequestsService } from '../../core/service-requests.service';
import { ToastService } from '../../core/toast.service';
import { textError } from '../../core/validation';
import { SkeletonComponent } from '../../shared/skeleton.component';
import { ToolbarComponent } from '../../shared/toolbar.component';

import { REQUEST_STATUS_LABEL } from './request-status';

@Component({
  selector: 'app-request-detail',
  imports: [DatePipe, FormsModule, IonButton, IonContent, IonHeader, IonTextarea, SkeletonComponent, ToolbarComponent],
  template: `
    <ion-header
      ><app-toolbar title="Solicitud" [back]="admin ? '/admin/solicitudes' : '/servicios/solicitudes'"
    /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow">
        @if (detail.hasValue()) {
          @if (detail.value(); as thread) {
            @let request = thread.request;
            <article class="nido-card">
              <h1 class="nido-section-title">{{ serviceTitle(request.type) }}</h1>
              <span class="request-status" [class]="request.status">{{ statusLabel[request.status] }}</span>
              @if (request.user; as user) {
                <p>
                  {{ customerName(user) }}
                  @if (user.phone) {
                    · {{ user.phone }}
                  }
                </p>
              }
              <time [attr.datetime]="request.created_at">{{ request.created_at | date: 'short' }}</time>
              <p class="message">{{ request.message }}</p>
              @if (admin && request.status !== 'done') {
                <ion-button fill="outline" [disabled]="busy() || detail.isLoading()" (click)="advance(request)">
                  {{ request.status === 'pending' ? 'Atender' : 'Terminar' }}
                </ion-button>
              }
            </article>

            <section class="thread" aria-label="Respuestas">
              @for (reply of thread.replies; track reply.id) {
                <article class="nido-card">
                  @if (reply.author_is_admin) {
                    <strong>Nido</strong> <span class="nido-official-badge">Oficial</span>
                  } @else {
                    <strong>{{ request.user ? customerName(request.user) : 'Tú' }}</strong>
                  }
                  <time [attr.datetime]="reply.created_at">{{ reply.created_at | date: 'short' }}</time>
                  <p class="message">{{ reply.body }}</p>
                </article>
              }
            </section>
            @if (admin || request.status !== 'done') {
              <div class="nido-card">
                @let error = replyError();
                <ion-textarea
                  mode="md"
                  fill="outline"
                  label="Responder"
                  labelPlacement="stacked"
                  rows="3"
                  [autoGrow]="true"
                  [disabled]="busy()"
                  [(ngModel)]="body"
                  #replyModel="ngModel"
                  required
                  [errorText]="error ?? ''"
                  [class.ion-invalid]="!!error && !!body()"
                  [class.ion-touched]="replyModel.touched"
                />
                <div class="nido-actions">
                  <ion-button [disabled]="!!error || busy() || detail.isLoading()" (click)="send()">Enviar</ion-button>
                </div>
              </div>
            }
          } @else {
            <p class="nido-empty">Esta solicitud no está disponible.</p>
          }
        } @else if (detail.isLoading()) {
          <app-skeleton variant="card" [count]="2" label="Cargando solicitud" />
        } @else if (detail.error()) {
          <p role="alert">No se pudo cargar la solicitud.</p>
          <ion-button fill="outline" (click)="detail.reload()">Reintentar</ion-button>
        }
      </main>
    </ion-content>
  `,
  styleUrls: ['../../shared/community.scss', './request-status.scss'],
  styles: `
    main,
    .thread {
      display: grid;
      gap: 12px;
    }
    .thread:empty {
      display: none;
    }
    time {
      display: block;
      margin-top: 4px;
      font-size: 0.85rem;
    }
    .message {
      margin-bottom: 0;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
  `,
})
export class RequestDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly requests = inject(ServiceRequestsService);
  private readonly adminService = inject(AdminService);
  private readonly toast = inject(ToastService);

  // El ActivatedRoute de Ionic no emite de forma síncrona: requireSync rompe la página (NG0601).
  private readonly id = toSignal(this.route.paramMap.pipe(map((params) => params.get('id'))), {
    initialValue: this.route.snapshot.paramMap.get('id'),
  });
  protected readonly admin = this.route.snapshot.data['admin'] === true;
  protected readonly body = linkedSignal({ source: this.id, computation: () => '' });
  protected readonly busy = signal(false);
  protected readonly customerName = customerName;
  protected readonly serviceTitle = serviceTitle;
  protected readonly statusLabel = REQUEST_STATUS_LABEL;
  protected readonly detail = resource({
    params: () => {
      const userId = this.auth.session()?.user.id;
      const id = this.id();
      return userId && id ? { id, userId } : undefined;
    },
    loader: ({ params, abortSignal }) => this.requests.detail(params.id, params.userId, this.admin, abortSignal),
  });

  ionViewWillEnter(): void {
    this.detail.reload();
  }

  protected replyError(): string | null {
    return textError(this.body(), 2000, 1);
  }

  protected async send(): Promise<void> {
    const id = this.id();
    if (!id || this.replyError()) return;
    const body = this.body().trim();
    await this.save(async () => {
      await this.requests.reply(id, body);
      if (this.id() === id) this.body.set('');
    }, 'No se pudo enviar la respuesta. Intenta de nuevo.');
  }

  protected advance(request: ServiceRequest): Promise<void> {
    const next = request.status === 'pending' ? 'in_progress' : 'done';
    return this.save(
      () => this.adminService.setRequestStatus(request.id, request.status, next),
      'No se pudo actualizar el estado. Intenta de nuevo.',
    );
  }

  private async save(action: () => Promise<void>, error: string): Promise<void> {
    if (this.busy() || this.detail.isLoading()) return;
    this.busy.set(true);
    try {
      await action();
    } catch {
      await this.toast.show(error);
    } finally {
      this.detail.reload();
      this.busy.set(false);
    }
  }
}
