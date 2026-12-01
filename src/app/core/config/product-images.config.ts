export const PRODUCT_IMAGES_CONFIG = {
  apiUrl: 'https://openapi.tcgtracking.com/v1',
  imageOrigin: 'https://cdn.tcgtracking.com',
  productUrl: 'https://www.tcgplayer.com/product/',
  categories: {
    'Magic the Gathering': 1,
    'Gundam Card Game': 86,
    'Pokemon TCG': 3,
  },
  requestTimeoutMs: 15000,
  maxSetsPerProduct: 4,
  maxSuggestions: 3,
  minimumSimilarity: 0.6,
} as const;
