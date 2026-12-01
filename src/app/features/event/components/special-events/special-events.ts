import { ChangeDetectionStrategy, Component, inject, Signal } from '@angular/core';
import { EventCard } from '../event-card/event-card';
import { Event } from '../../models/event';
import { EventService } from '../../services/event';
import { EVENT_COPY } from '../../event.copy';

@Component({
  selector: 'app-special-events',
  imports: [EventCard],
  templateUrl: './special-events.html',
  styleUrl: './special-events.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpecialEvents {
  private readonly eventService = inject(EventService);
  protected readonly specialEvents: Signal<readonly Event[]> = this.eventService.specialEvents;
  protected readonly copy = EVENT_COPY;
}
