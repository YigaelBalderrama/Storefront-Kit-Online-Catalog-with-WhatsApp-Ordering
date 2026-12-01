import {
  CONTACT_DAYS,
  CONTACT_PHONE_PATTERN,
  CONTACT_TEXT_LIMIT,
  CONTACT_TIME_PATTERN,
  CONTACT_URL_LIMIT,
  SOCIAL_NETWORKS,
} from '../contact.config';
import { ContactDetails, OpeningHours } from '../models/contact';

export function isContactUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > CONTACT_URL_LIMIT) return false;
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function isOpeningHours(value: OpeningHours): boolean {
  return (
    value.closed ||
    (CONTACT_TIME_PATTERN.test(value.opens) &&
      CONTACT_TIME_PATTERN.test(value.closes) &&
      value.opens < value.closes)
  );
}

export function parseContactDetails(value: unknown): ContactDetails {
  if (!value || typeof value !== 'object') throw new Error('INVALID_CONTACTS');
  const data = value as Partial<ContactDetails>;
  if (
    typeof data.phone !== 'string' ||
    (data.phone !== '' && !CONTACT_PHONE_PATTERN.test(data.phone)) ||
    typeof data.address !== 'string' ||
    data.address.length > CONTACT_TEXT_LIMIT ||
    !isContactUrl(data.mapUrl) ||
    !data.social ||
    !SOCIAL_NETWORKS.every((network) => isContactUrl(data.social?.[network])) ||
    !Array.isArray(data.hours) ||
    data.hours.length !== CONTACT_DAYS.length ||
    !CONTACT_DAYS.every((day, index) => {
      const hours = data.hours?.[index];
      return (
        hours &&
        hours.day === day &&
        typeof hours.closed === 'boolean' &&
        typeof hours.opens === 'string' &&
        typeof hours.closes === 'string' &&
        isOpeningHours(hours)
      );
    })
  )
    throw new Error('INVALID_CONTACTS');
  return {
    phone: data.phone.trim(),
    address: data.address.trim(),
    mapUrl: data.mapUrl.trim(),
    social: Object.fromEntries(
      SOCIAL_NETWORKS.map((network) => [network, data.social![network].trim()]),
    ) as ContactDetails['social'],
    hours: data.hours.map(({ day, closed, opens, closes }) => ({ day, closed, opens, closes })),
  };
}
