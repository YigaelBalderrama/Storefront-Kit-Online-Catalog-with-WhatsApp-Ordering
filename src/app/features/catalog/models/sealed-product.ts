import { PRODUCT_IMAGES_CONFIG } from '../../../core/config/product-images.config';
import { CatalogSection, parseCatalogSection } from './catalog-section';

export interface SealedProduct {
  readonly id: number;
  readonly name: string;
  readonly image: string;
  readonly url: string;
  readonly setName: string;
  readonly category: CatalogSection;
}

export type StoredSealedProduct = Omit<SealedProduct, 'category'> & { readonly category: string };

export function isSealedProduct(value: unknown): value is SealedProduct {
  return isStoredSealedProduct(value) && parseCatalogSection(value.category) === value.category;
}

export function isStoredSealedProduct(value: unknown): value is StoredSealedProduct {
  if (!value || typeof value !== 'object') return false;
  const product = value as SealedProduct;
  return (
    Number.isSafeInteger(product.id) &&
    product.id > 0 &&
    typeof product.name === 'string' &&
    product.name.trim().length > 0 &&
    typeof product.setName === 'string' &&
    product.setName.trim().length > 0 &&
    typeof product.category === 'string' &&
    product.category.trim().length > 0 &&
    product.image === `${PRODUCT_IMAGES_CONFIG.imageOrigin}/product/${product.id}_200w.jpg` &&
    product.url === `${PRODUCT_IMAGES_CONFIG.productUrl}${product.id}`
  );
}
