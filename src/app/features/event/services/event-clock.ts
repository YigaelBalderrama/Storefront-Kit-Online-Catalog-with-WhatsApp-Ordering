import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { EVENT_CLOCK_INTERVAL_MS } from '../event.config';

@Injectable({ providedIn: 'root' })
export class EventClock {
  private readonly current = signal(new Date());
  readonly now = this.current.asReadonly();

  constructor() {
    const update = () => this.current.set(new Date());
    const interval = setInterval(update, EVENT_CLOCK_INTERVAL_MS);
    document.addEventListener('visibilitychange', update);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', update);
    });
  }
}
