import { STORE_CONFIG } from '../../../core/config/store.config';
import { EVENT_WEEKDAYS, EventWeekday } from '../event.config';
import { Event } from '../models/event';

export interface ScheduledEvent {
  readonly event: Event;
  readonly offsetDays: number | null;
  readonly minutes: number;
  readonly dateLabel: string;
}

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const DAYS_PER_WEEK = EVENT_WEEKDAYS.length;
const localDateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: STORE_CONFIG.timeZone,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const dateLabelFormatter = new Intl.DateTimeFormat(STORE_CONFIG.locale, {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

export function eventLocalTime(now: Date) {
  const parts = Object.fromEntries(
    localDateFormatter.formatToParts(now).map((part) => [part.type, part.value]),
  );
  const date = new Date(
    Date.UTC(Number(parts['year']), Number(parts['month']) - 1, Number(parts['day'])),
  );
  const dayIndex = (date.getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  return {
    date,
    dayIndex,
    weekday: EVENT_WEEKDAYS[dayIndex],
    minutes: Number(parts['hour']) * MINUTES_PER_HOUR + Number(parts['minute']),
  };
}

export function scheduleEvents(
  events: readonly Event[],
  now: Date,
  day?: EventWeekday,
): readonly ScheduledEvent[] {
  const local = eventLocalTime(now);
  return events
    .map((event): ScheduledEvent => {
      const minutes = event.time
        ? Number(event.time.slice(0, 2)) * MINUTES_PER_HOUR + Number(event.time.slice(3))
        : MINUTES_PER_DAY;
      const offsets = event.days
        .filter((weekday) => !day || weekday === day)
        .map((weekday) => {
          const offset =
            (EVENT_WEEKDAYS.indexOf(weekday) - local.dayIndex + DAYS_PER_WEEK) % DAYS_PER_WEEK;
          return offset === 0 && minutes < local.minutes ? DAYS_PER_WEEK : offset;
        });
      if (!offsets.length) return { event, offsetDays: null, minutes, dateLabel: '' };
      const offsetDays = Math.min(...offsets);
      const nextDate = new Date(local.date);
      nextDate.setUTCDate(nextDate.getUTCDate() + offsetDays);
      return { event, offsetDays, minutes, dateLabel: dateLabelFormatter.format(nextDate) };
    })
    .sort(
      (a, b) =>
        (a.offsetDays ?? Infinity) - (b.offsetDays ?? Infinity) ||
        a.minutes - b.minutes ||
        a.event.name.localeCompare(b.event.name, STORE_CONFIG.locale) ||
        a.event.id.localeCompare(b.event.id),
    );
}
