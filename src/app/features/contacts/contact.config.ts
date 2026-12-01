export const CONTACT_STORAGE_KEY = 'store-contacts-v1';
export const CONTACT_TEXT_LIMIT = 300;
export const CONTACT_URL_LIMIT = 2048;
export const CONTACT_SUCCESS_DURATION_MS = 4000;
export const CONTACT_DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;
export const SOCIAL_NETWORKS = ['whatsapp', 'facebook', 'instagram', 'tiktok', 'youtube'] as const;
export const CONTACT_TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const CONTACT_PHONE_PATTERN = /^\+?\d[\d\s()-]{5,23}\d$/;
