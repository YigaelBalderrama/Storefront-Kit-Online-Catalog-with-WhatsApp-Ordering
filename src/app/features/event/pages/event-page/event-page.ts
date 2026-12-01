import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { AuthService } from '../../../../core/auth/auth.service';
import { EventCard } from '../../components/event-card/event-card';
import { EventService } from '../../services/event';
import { EventClock } from '../../services/event-clock';
import { EVENT_WEEKDAYS, EventWeekday, EVENT_FORMATS, EventFormat } from '../../event.config';
import { EVENT_COPY } from '../../event.copy';
import { eventLocalTime, scheduleEvents } from '../../mappers/event-schedule';

@Component({
  selector: 'app-event-page',
  imports: [EventCard, MatButtonModule, MatFormFieldModule, MatSelectModule, RouterLink],
  templateUrl: './event-page.html',
  styleUrl: './event-page.scss',
})
export class EventPage {
  protected readonly auth = inject(AuthService);
  private readonly eventService = inject(EventService);
  private readonly clock = inject(EventClock);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  protected readonly copy = EVENT_COPY;
  protected readonly weekdays = EVENT_WEEKDAYS;
  protected readonly formats = EVENT_FORMATS;
  protected readonly day = computed<EventWeekday | 'all' | 'today'>(() => {
    const value = this.query().get('dia');
    return value === 'today' ? value : (EVENT_WEEKDAYS.find((day) => day === value) ?? 'all');
  });
  protected readonly format = computed<EventFormat | 'all'>(
    () => EVENT_FORMATS.find((format) => format === this.query().get('formato')) ?? 'all',
  );
  protected readonly scheduled = computed(() => {
    const selectedDay = this.day();
    const now = this.clock.now();
    const weekday =
      selectedDay === 'today'
        ? eventLocalTime(now).weekday
        : selectedDay === 'all'
          ? undefined
          : selectedDay;
    const events = [...this.eventService.events(), ...this.eventService.specialEvents()].filter(
      (event) =>
        (this.format() === 'all' || event.format === this.format()) &&
        (!weekday || event.days.includes(weekday)),
    );
    const scheduled = scheduleEvents(events, now, weekday);
    return selectedDay === 'today' ? scheduled.filter((item) => item.offsetDays === 0) : scheduled;
  });
  protected readonly groups = computed(() => [
    {
      id: 'today',
      title: this.copy.today,
      items: this.scheduled().filter((item) => item.offsetDays === 0),
    },
    {
      id: 'upcoming',
      title: this.copy.upcoming,
      items: this.scheduled().filter((item) => item.offsetDays !== null && item.offsetDays > 0),
    },
    {
      id: 'unconfirmed',
      title: this.copy.unconfirmed,
      items: this.scheduled().filter((item) => item.offsetDays === null),
    },
  ]);

  protected filter(day: string, format: string): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { dia: day === 'all' ? null : day, formato: format === 'all' ? null : format },
      queryParamsHandling: 'merge',
    });
  }
}
