import { Directive, effect, ElementRef, inject, input, signal } from '@angular/core';

import { REDUCED_MOTION } from '../../core/reduced-motion';

const AUTO_ADVANCE_INTERVAL_MS = 6000;

@Directive({
  selector: '[appHighlightRail]',
  host: {
    '(pointerenter)': 'hover($event, true)',
    '(pointerleave)': 'hover($event, false)',
    '(touchstart)': 'touching.set(true)',
    '(touchend)': 'touching.set($event.touches.length > 0)',
    '(touchcancel)': 'touching.set($event.touches.length > 0)',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'focusOut($event)',
  },
})
export class HighlightRailDirective {
  private readonly rail = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly reducedMotion = inject(REDUCED_MOTION);
  readonly appHighlightRail = input.required<boolean>();
  protected readonly touching = signal(false);
  protected readonly focused = signal(false);
  private readonly hovering = signal(false);

  constructor() {
    effect((onCleanup) => {
      if (!this.appHighlightRail() || this.reducedMotion() || this.touching() || this.focused() || this.hovering())
        return;
      const timer = window.setInterval(() => this.advance(), AUTO_ADVANCE_INTERVAL_MS);
      onCleanup(() => window.clearInterval(timer));
    });
  }

  protected hover(event: PointerEvent, inside: boolean): void {
    if (event.pointerType !== 'touch') this.hovering.set(inside);
  }

  protected focusOut(event: FocusEvent): void {
    if (!this.rail.contains(event.relatedTarget as Node | null)) this.focused.set(false);
  }

  private advance(): void {
    const rail = this.rail;
    const remaining = rail.scrollWidth - rail.clientWidth - rail.scrollLeft;
    if (remaining <= 2) {
      if (rail.scrollLeft > 0) rail.scrollTo({ left: 0, behavior: 'smooth' });
      return;
    }

    const start = rail.getBoundingClientRect().left + parseFloat(getComputedStyle(rail).scrollPaddingLeft);
    const next = Array.from(rail.querySelectorAll<HTMLElement>('.nido-highlight-card')).find(
      (card) => card.getBoundingClientRect().left > start + 2,
    );
    rail.scrollBy({ left: next ? next.getBoundingClientRect().left - start : remaining, behavior: 'smooth' });
  }
}
