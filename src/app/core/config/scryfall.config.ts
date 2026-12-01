export const SCRYFALL_CONFIG = {
  collectionUrl: 'https://api.scryfall.com/cards/collection',
  imageOrigin: 'https://cards.scryfall.io',
  cardOrigin: 'https://scryfall.com',
  batchSize: 75,
  requestIntervalMs: 600,
  requestTimeoutMs: 20000,
} as const;
