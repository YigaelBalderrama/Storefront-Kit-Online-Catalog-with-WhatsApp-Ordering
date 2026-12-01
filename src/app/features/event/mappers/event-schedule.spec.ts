import { Event } from '../models/event';
import { eventLocalTime, scheduleEvents } from './event-schedule';

const base: Event = {
  id: 'test',
  name: 'Evento',
  days: ['tuesday'],
  time: '12:00',
  format: 'standard',
  description: 'Evento',
  image: '',
  imageLogo: '',
};

describe('Event schedule in Bolivia', () => {
  it('uses the store timezone near midnight instead of UTC or the browser timezone', () => {
    expect(eventLocalTime(new Date('2026-12-02T03:59:00Z')).weekday).toBe('tuesday');
    expect(eventLocalTime(new Date('2026-12-02T04:00:00Z')).weekday).toBe('wednesday');
  });
  it('includes the scheduled minute and advances elapsed occurrences to the next chosen day', () => {
    expect(scheduleEvents([base], new Date('2026-12-01T16:00:00Z'))[0].offsetDays).toBe(0);
    expect(scheduleEvents([base], new Date('2026-12-01T16:01:00Z'))[0].offsetDays).toBe(7);
    expect(
      scheduleEvents(
        [{ ...base, days: ['tuesday', 'thursday'] }],
        new Date('2026-12-01T16:01:00Z'),
      )[0].offsetDays,
    ).toBe(2);
  });
  it('calculates the selected weekday occurrence for multi-day events', () => {
    const event: Event = { ...base, days: ['tuesday', 'friday'] };
    expect(scheduleEvents([event], new Date('2026-12-01T14:00:00Z'), 'friday')[0].offsetDays).toBe(
      3,
    );
  });
  it('keeps unknown hours after timed events, and unscheduled events last', () => {
    const values = [
      { ...base, id: 'no-date', days: [] },
      { ...base, id: 'no-time', time: undefined },
      base,
    ];
    expect(
      scheduleEvents(values, new Date('2026-12-01T14:00:00Z')).map((item) => item.event.id),
    ).toEqual(['test', 'no-time', 'no-date']);
  });
});
