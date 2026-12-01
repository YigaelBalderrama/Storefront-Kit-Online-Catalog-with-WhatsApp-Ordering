import { Product } from './product';
import { RestockEntry } from './restock-entry';
import { isScryfallCard } from './scryfall-card';
import {
  CATALOG_SECTIONS,
  mergeCatalogSections,
  parseCatalogSection,
  resolveCatalogSection,
  sectionName,
} from './catalog-section';
import { isSealedProduct, isStoredSealedProduct } from './sealed-product';

export const INVENTORY_STORAGE_KEY = 'online-store.inventory.v1';
export const INVENTORY_VERSION = 1;
export const MONEY_SCALE = 100;
const MONEY_ROUNDING_TOLERANCE = 0.000001;
export const NEW_PRODUCT_IMAGE = '/images/product-placeholder.svg';

export interface Inventory {
  readonly version: typeof INVENTORY_VERSION;
  readonly products: readonly Product[];
  readonly pricesVisible: boolean;
  readonly sections?: readonly string[];
}

export function normalizeProductName(name: string): string {
  return name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function isStock(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function isPrice(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    value >= 0 &&
    Number.isSafeInteger(Math.round(value * MONEY_SCALE)) &&
    Math.abs(value * MONEY_SCALE - Math.round(value * MONEY_SCALE)) < MONEY_ROUNDING_TOLERANCE
  );
}

export function isRestockEntry(entry: RestockEntry): boolean {
  return (
    typeof entry.name === 'string' &&
    normalizeProductName(entry.name).length > 0 &&
    isStock(entry.quantity) &&
    isPrice(entry.price) &&
    (entry.category === undefined || sectionName(entry.category) !== undefined) &&
    (entry.sealedProduct === undefined || isSealedProduct(entry.sealedProduct)) &&
    !(entry.sealedProduct && entry.scryfall) &&
    (entry.scryfall === undefined || isScryfallCard(entry.scryfall))
  );
}

export function parseInventory(raw: string): Inventory {
  const value: unknown = JSON.parse(raw);
  if (
    !value ||
    typeof value !== 'object' ||
    !('version' in value) ||
    value.version !== INVENTORY_VERSION ||
    !('pricesVisible' in value) ||
    typeof value.pricesVisible !== 'boolean' ||
    !('products' in value) ||
    !Array.isArray(value.products)
  )
    throw new Error('INVALID_INVENTORY');
  const ids = new Set<string>();
  const names = new Set<string>();
  for (const product of value.products as unknown[]) {
    if (
      !product ||
      typeof product !== 'object' ||
      !('id' in product) ||
      typeof product.id !== 'string' ||
      !product.id ||
      ids.has(product.id) ||
      !('name' in product) ||
      typeof product.name !== 'string' ||
      !normalizeProductName(product.name) ||
      names.has(normalizeProductName(product.name)) ||
      !('description' in product) ||
      typeof product.description !== 'string' ||
      !('category' in product) ||
      typeof product.category !== 'string' ||
      !('image' in product) ||
      typeof product.image !== 'string' ||
      !(
        product.image.startsWith('/images/') ||
        ('sealedProduct' in product &&
          isStoredSealedProduct(product.sealedProduct) &&
          product.image === product.sealedProduct.image) ||
        ('scryfall' in product &&
          isScryfallCard(product.scryfall) &&
          product.image === product.scryfall.image)
      ) ||
      ('scryfall' in product && !isScryfallCard(product.scryfall)) ||
      ('sealedProduct' in product && !isStoredSealedProduct(product.sealedProduct)) ||
      !('price' in product) ||
      !isPrice(product.price) ||
      !('stock' in product) ||
      !isStock(product.stock) ||
      ('isNew' in product && typeof product.isNew !== 'boolean')
    )
      throw new Error('INVALID_INVENTORY');
    ids.add(product.id);
    names.add(normalizeProductName(product.name));
  }
  const inventory = value as Inventory;
  if (
    inventory.sections !== undefined &&
    (!Array.isArray(inventory.sections) ||
      inventory.sections.some((section) => !sectionName(section)))
  )
    throw new Error('INVALID_INVENTORY');
  const sections = mergeCatalogSections(inventory.sections ?? CATALOG_SECTIONS, []);
  return {
    ...inventory,
    sections,
    products: inventory.products.map((product) => ({
      ...product,
      category: resolveCatalogSection(product.category, sections) ?? product.category,
      ...(product.sealedProduct
        ? {
            sealedProduct: {
              ...product.sealedProduct,
              category:
                parseCatalogSection(product.sealedProduct.category) ??
                product.sealedProduct.category,
            },
          }
        : {}),
    })),
  };
}
