import { InjectionToken } from '@angular/core';
import type { Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { fromEvent, map } from 'rxjs';

export const REDUCED_MOTION = new InjectionToken<Signal<boolean>>('Reduced motion preference', {
  factory: () => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    return toSignal(fromEvent<MediaQueryListEvent>(preference, 'change').pipe(map((event) => event.matches)), {
      initialValue: preference.matches,
    });
  },
});
