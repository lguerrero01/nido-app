import { Component, viewChild } from '@angular/core';
import { IonContent, IonHeader } from '@ionic/angular';
import type { ViewWillEnter } from '@ionic/angular';

import { ToolbarComponent } from '../../shared/toolbar.component';

import { CommunityFeedComponent } from './community-feed.component';

@Component({
  selector: 'app-community',
  imports: [CommunityFeedComponent, IonContent, IonHeader, ToolbarComponent],
  template: `
    <ion-header><app-toolbar title="Comunidad" /></ion-header>
    <ion-content class="ion-padding">
      <main class="max-w narrow">
        <h1 class="nido-section-title">Comunidad</h1>
        <app-community-feed />
      </main>
    </ion-content>
  `,
})
export class CommunityPage implements ViewWillEnter {
  private readonly feed = viewChild(CommunityFeedComponent);

  ionViewWillEnter(): void {
    this.feed()?.refresh();
  }
}
