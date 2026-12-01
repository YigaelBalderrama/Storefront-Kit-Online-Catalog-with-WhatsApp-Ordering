import { computed, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { EVENTS } from '../data/events';
import { SPECIAL_EVENTS } from '../data/specialEvents';
import { Event, EventDraft } from '../models/event';
import { AuthService } from '../../../core/auth/auth.service';
import {
  EVENT_FORMATS,
  EVENT_WEEKDAYS,
  EVENT_TIME_PATTERN,
  EVENT_NAME_MAX_LENGTH,
  EVENT_DESCRIPTION_MIN_LENGTH,
} from '../event.config';

export const EVENTS_SOURCE = new InjectionToken<unknown>('EVENTS_SOURCE', {
  providedIn: 'root',
  factory: () => EVENTS,
});

export const SPECIAL_EVENTS_SOURCE = new InjectionToken<unknown>('SPECIAL_EVENTS_SOURCE', {
  providedIn: 'root',
  factory: () => SPECIAL_EVENTS,
});

function copyEventList(source: unknown): readonly Event[] {
  return Array.isArray(source) ? [...(source as readonly Event[])] : [];
}

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly auth = inject(AuthService);
  readonly #events = signal<readonly Event[]>(copyEventList(inject(EVENTS_SOURCE)));
  readonly events = this.#events.asReadonly();
  readonly hasEvents = computed(() => Array.isArray(this.#events()) && this.#events().length > 0);
  readonly count = computed(() => (Array.isArray(this.#events()) ? this.#events().length : 0));
  readonly isEmpty = computed(() => !this.hasEvents());

  readonly #specialEvents = signal<readonly Event[]>(copyEventList(inject(SPECIAL_EVENTS_SOURCE)));
  readonly specialEvents = this.#specialEvents.asReadonly();
  readonly hasSpecialEvents = computed(
    () => Array.isArray(this.#specialEvents()) && this.#specialEvents().length > 0,
  );
  readonly specialCount = computed(() =>
    Array.isArray(this.#specialEvents()) ? this.#specialEvents().length : 0,
  );
  readonly isSpecialEmpty = computed(() => !this.hasSpecialEvents());

  getAll(): readonly Event[] {
    return Array.isArray(this.#events()) ? this.#events() : [];
  }

  getById(id: string): Event | undefined {
    return this.getAll().find((event) => event.id === id);
  }

  add(draft: EventDraft): void {
    if (!this.auth.validateSession() || !this.auth.isAdmin()) throw new Error('ADMIN_REQUIRED');
    if (
      !draft.name.trim() ||
      draft.name.trim().length > EVENT_NAME_MAX_LENGTH ||
      draft.description.trim().length < EVENT_DESCRIPTION_MIN_LENGTH ||
      !draft.image ||
      !draft.time ||
      !EVENT_TIME_PATTERN.test(draft.time) ||
      !EVENT_FORMATS.includes(draft.format) ||
      !Array.isArray(draft.days) ||
      draft.days.some((day) => !EVENT_WEEKDAYS.includes(day))
    )
      throw new Error('INVALID_EVENT');
    const event: Event = {
      ...draft,
      id: crypto.randomUUID(),
      name: draft.name.trim(),
      description: draft.description.trim(),
      days: EVENT_WEEKDAYS.filter((day) => draft.days.includes(day)),
    };
    this.#events.update((events) => [event, ...events]);
  }

  getAllSpecial(): readonly Event[] {
    return Array.isArray(this.#specialEvents()) ? this.#specialEvents() : [];
  }

  getSpecialById(id: string): Event | undefined {
    return this.getAllSpecial().find((event) => event.id === id);
  }
}
