import { Component, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonContent, IonHeader } from '@ionic/angular';
import type { ViewWillEnter } from '@ionic/angular';
import { map } from 'rxjs';

import { ToolbarComponent } from '../../shared/toolbar.component';

import { CommunityFeedComponent } from './community-feed.component';

@Component({
  selector: 'app-community',
  imports: [CommunityFeedComponent, IonContent, IonHeader, RouterLink, ToolbarComponent],
  template: `
    <ion-header><app-toolbar title="Comunidad" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow">
        <h1 class="nido-section-title">Comunidad</h1>
        @if (focusPost()) {
          <p><a routerLink="/comunidad">Ver todas las publicaciones</a></p>
        }
        <app-community-feed [focusPost]="focusPost() ?? undefined" />
      </main>
    </ion-content>
  `,
})
export class CommunityPage implements ViewWillEnter {
  private readonly feed = viewChild(CommunityFeedComponent);
  protected readonly focusPost = toSignal(inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id'))));

  ionViewWillEnter(): void {
    this.feed()?.refresh();
  }
}
