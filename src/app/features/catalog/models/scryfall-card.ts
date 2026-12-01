import { SCRYFALL_CONFIG } from '../../../core/config/scryfall.config';

export interface ScryfallCard {
  readonly id: string;
  readonly name: string;
  readonly image: string;
  readonly url: string;
  readonly typeLine: string;
  readonly oracleText: string;
  readonly setName: string;
  readonly collectorNumber: string;
}

export function isScryfallUrl(value: unknown, origin: string): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.origin === origin && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function isScryfallCard(value: unknown): value is ScryfallCard {
  if (!value || typeof value !== 'object') return false;
  const card = value as Record<string, unknown>;
  return (
    typeof card['id'] === 'string' &&
    card['id'].length > 0 &&
    typeof card['name'] === 'string' &&
    card['name'].length > 0 &&
    isScryfallUrl(card['image'], SCRYFALL_CONFIG.imageOrigin) &&
    isScryfallUrl(card['url'], SCRYFALL_CONFIG.cardOrigin) &&
    typeof card['typeLine'] === 'string' &&
    typeof card['oracleText'] === 'string' &&
    typeof card['setName'] === 'string' &&
    typeof card['collectorNumber'] === 'string'
  );
}
