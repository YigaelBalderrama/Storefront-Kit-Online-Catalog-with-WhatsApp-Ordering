import { CONTACT_DAYS, SOCIAL_NETWORKS } from '../contact.config';

export type ContactDay = (typeof CONTACT_DAYS)[number];
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];
export interface OpeningHours {
  readonly day: ContactDay;
  readonly closed: boolean;
  readonly opens: string;
  readonly closes: string;
}
export interface ContactDetails {
  readonly phone: string;
  readonly address: string;
  readonly mapUrl: string;
  readonly social: Readonly<Record<SocialNetwork, string>>;
  readonly hours: readonly OpeningHours[];
}
