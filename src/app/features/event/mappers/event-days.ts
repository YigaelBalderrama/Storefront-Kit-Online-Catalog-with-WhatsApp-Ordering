import { EVENT_WEEKDAYS, EventWeekday } from '../event.config';
import { EVENT_COPY } from '../event.copy';

export function formatEventDays(days: readonly EventWeekday[]): string | undefined {
  return (
    EVENT_WEEKDAYS.filter((day) => days.includes(day))
      .map((day) => EVENT_COPY.weekdays[day])
      .join(', ') || undefined
  );
}
