import { booleanAttribute, Component, computed, input } from '@angular/core';

type SkeletonVariant = 'line' | 'image' | 'row' | 'card' | 'grid' | 'rail' | 'form' | 'article' | 'chips';

@Component({
  selector: 'app-skeleton',
  host: { role: 'status' },
  template: `
    <span class="sr-only">{{ label() }}</span>
    @let layout = variant();
    <div class="placeholder" [class]="layout" aria-hidden="true">
      @for (index of items(); track index) {
        @switch (layout) {
          @case ('chips') {
            <div class="shape chip-shape"></div>
          }
          @case ('line') {
            <div class="shape line-shape"></div>
          }
          @case ('image') {
            <div class="shape media"></div>
          }
          @case ('form') {
            <div class="field">
              <div class="shape caption"></div>
              <div class="shape input"></div>
            </div>
          }
          @case ('row') {
            <div class="row-shape">
              @if (thumbnail()) {
                <div class="shape thumbnail"></div>
              }
              <div class="copy">
                <div class="shape line-shape"></div>
                <div class="shape caption"></div>
              </div>
              <div class="shape trailing"></div>
            </div>
          }
          @default {
            <div class="card-shape">
              @if (thumbnail() || layout === 'article') {
                <div class="shape media"></div>
              }
              <div class="body">
                <div class="shape line-shape"></div>
                <div class="shape caption"></div>
                <div class="shape detail"></div>
              </div>
            </div>
          }
        }
      }
    </div>
  `,
  styleUrl: './skeleton.component.scss',
})
export class SkeletonComponent {
  readonly variant = input<SkeletonVariant>('line');
  readonly label = input('Cargando contenido');
  readonly count = input(1);
  readonly thumbnail = input(false, { transform: booleanAttribute });
  protected readonly items = computed(() => Array.from({ length: this.count() }, (_, index) => index));
}
