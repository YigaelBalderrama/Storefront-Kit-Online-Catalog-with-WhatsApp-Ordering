import { PRODUCT_IMAGES_CONFIG } from '../../../core/config/product-images.config';
import { SealedProductResponse, SealedSetResponse } from '../interfaces/sealed-response';
import { CatalogSection } from '../models/catalog-section';
import { SealedProduct, isSealedProduct } from '../models/sealed-product';

export function imageSearchWords(name: string): string[] {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\b(?:magic:?\s*(the gathering)?|mtg|pokemon|yu[\s-]*gi[\s-]*oh!?)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function similarity(name: string, candidate: string): number {
  const words = new Set(imageSearchWords(name));
  const other = new Set(imageSearchWords(candidate));
  const shared = [...words].filter((word) => other.has(word)).length;
  return words.size + other.size ? (2 * shared) / (words.size + other.size) : 0;
}

export function parseSealedSets(payload: unknown): readonly SealedSetResponse[] {
  if (
    !payload ||
    typeof payload !== 'object' ||
    !('sets' in payload) ||
    !Array.isArray(payload.sets)
  )
    throw new Error('INVALID_IMAGE_RESPONSE');
  return payload.sets.map((value: unknown) => {
    if (!value || typeof value !== 'object') throw new Error('INVALID_IMAGE_RESPONSE');
    const set = value as SealedSetResponse;
    if (
      !Number.isSafeInteger(set.id) ||
      set.id <= 0 ||
      typeof set.name !== 'string' ||
      (set.abbreviation != null && typeof set.abbreviation !== 'string')
    )
      throw new Error('INVALID_IMAGE_RESPONSE');
    return set;
  });
}

export function selectProductSets(
  name: string,
  sets: readonly SealedSetResponse[],
): readonly SealedSetResponse[] {
  const words = new Set(imageSearchWords(name));
  return sets
    .map((set) => {
      const tokens = imageSearchWords(
        set.name.replace(/^(?:[A-Z]+\d+[a-z]?|Starter Deck \d+):\s*/i, ''),
      );
      const abbreviation = imageSearchWords(set.abbreviation ?? '').join('');
      const matches = tokens.length > 0 && tokens.every((word) => words.has(word));
      return {
        set,
        score: matches ? tokens.length : abbreviation && words.has(abbreviation) ? 1 : 0,
      };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.set.id - b.set.id)
    .slice(0, PRODUCT_IMAGES_CONFIG.maxSetsPerProduct)
    .map(({ set }) => set);
}

export function parseSealedProducts(
  payload: unknown,
  category: CatalogSection,
): readonly SealedProduct[] {
  if (
    !payload ||
    typeof payload !== 'object' ||
    !('products' in payload) ||
    !Array.isArray(payload.products) ||
    !('set_name' in payload) ||
    typeof payload.set_name !== 'string' ||
    !('product_type' in payload) ||
    payload.product_type !== 'sealed'
  )
    throw new Error('INVALID_IMAGE_RESPONSE');
  return payload.products.flatMap((value: unknown) => {
    if (!value || typeof value !== 'object') throw new Error('INVALID_IMAGE_RESPONSE');
    const source = value as SealedProductResponse;
    if ((source.rarity && source.rarity !== 'None') || source.number) return [];
    const product: SealedProduct = {
      id: source.id,
      name: source.name,
      image: source.image_url,
      url: `${PRODUCT_IMAGES_CONFIG.productUrl}${source.id}`,
      setName: payload.set_name as string,
      category,
    };
    return isSealedProduct(product) ? [product] : [];
  });
}

export function rankSealedProducts(
  name: string,
  products: readonly SealedProduct[],
  sets: readonly SealedSetResponse[] = [],
): readonly SealedProduct[] {
  return [...new Map(products.map((product) => [product.id, product])).values()]
    .map((product) => {
      const set = sets.find((candidate) => candidate.name === product.setName);
      const abbreviation = imageSearchWords(set?.abbreviation ?? '').join('');
      const expanded = imageSearchWords(name)
        .map((word) => (abbreviation && word === abbreviation ? product.setName : word))
        .join(' ');
      return {
        product,
        score: Math.max(similarity(name, product.name), similarity(expanded, product.name)),
      };
    })
    .filter(({ score }) => score >= PRODUCT_IMAGES_CONFIG.minimumSimilarity)
    .sort((a, b) => b.score - a.score || a.product.id - b.product.id)
    .slice(0, PRODUCT_IMAGES_CONFIG.maxSuggestions)
    .map(({ product }) => product);
}
