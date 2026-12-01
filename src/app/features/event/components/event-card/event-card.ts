import { Component, computed, input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { EVENT_COPY } from '../../event.copy';
import { Event } from '../../models/event';
import { formatEventDays } from '../../mappers/event-days';

@Component({
  selector: 'app-event-card',
  imports: [MatCardModule, MatIconModule],
  templateUrl: './event-card.html',
  styleUrl: './event-card.scss',
})
export class EventCard {
  readonly event = input.required<Event>();
  readonly nextDate = input('');
  protected readonly daysLabel = computed(() => formatEventDays(this.event().days));
  protected readonly copy = EVENT_COPY;
}
