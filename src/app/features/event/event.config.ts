export const EVENT_WEEKDAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;

export type EventWeekday = (typeof EVENT_WEEKDAYS)[number];

export const EVENT_FORMATS = [
  'standard',
  'commander',
  'duel',
  'expanded',
  'academy',
  'prerelease',
  'league',
  'other',
] as const;
export type EventFormat = (typeof EVENT_FORMATS)[number];
export const EVENT_TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const EVENT_NAME_MAX_LENGTH = 80;
export const EVENT_DESCRIPTION_MIN_LENGTH = 3;
export const EVENT_CLOCK_INTERVAL_MS = 60_000;
