import { Injectable } from '@angular/core';
import { PRODUCT_SECTION_IMAGES_CONFIG } from '../config/product-section-images.config';
import { parseCatalogSection } from '../models/catalog-section';

@Injectable({ providedIn: 'root' })
export class ProductImages {
  normalizeSection(value: unknown): string | undefined {
    if (typeof value !== 'string' || !value.trim()) return undefined;
    return parseCatalogSection(value) ?? value;
  }

  resolve(section: unknown): string {
    const canonical = parseCatalogSection(section);
    return canonical
      ? PRODUCT_SECTION_IMAGES_CONFIG.images[canonical]
      : PRODUCT_SECTION_IMAGES_CONFIG.defaultImage;
  }

  resolveExisting(image: string, section: unknown): string {
    return image === PRODUCT_SECTION_IMAGES_CONFIG.defaultImage ? this.resolve(section) : image;
  }
}
