import { EventFormat, EventWeekday } from '../event.config';

export interface Event {
  readonly id: string;
  readonly name: string;
  readonly imageLogo: string;
  readonly days: readonly EventWeekday[];
  readonly time?: string;
  readonly format: EventFormat;
  readonly description: string;
  readonly image: string;
}

export type EventDraft = Omit<Event, 'id'>;
