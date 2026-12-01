import { Injectable } from '@angular/core';
import { PRODUCT_IMAGES_CONFIG } from '../../../core/config/product-images.config';
import { CATALOG_SECTIONS, CatalogSection, parseCatalogSection } from '../models/catalog-section';
import { RestockEntry } from '../models/restock-entry';
import { SealedProduct } from '../models/sealed-product';
import { normalizeProductName } from '../models/inventory';
import { SealedSetResponse } from '../interfaces/sealed-response';
import {
  parseSealedProducts,
  parseSealedSets,
  rankSealedProducts,
  selectProductSets,
} from '../mappers/sealed-products';

@Injectable({ providedIn: 'root' })
export class SealedProductImages {
  private readonly cache = new Map<string, unknown>();

  async find(
    entries: readonly RestockEntry[],
    abortSignal: AbortSignal,
  ): Promise<ReadonlyMap<string, readonly SealedProduct[]>> {
    const matches = new Map<string, readonly SealedProduct[]>();
    for (const entry of entries) {
      abortSignal.throwIfAborted();
      const candidates: SealedProduct[] = [];
      const candidateSets: SealedSetResponse[] = [];
      const knownSection = parseCatalogSection(entry.category);
      const sections: readonly CatalogSection[] = entry.category
        ? knownSection
          ? [knownSection]
          : []
        : CATALOG_SECTIONS;
      for (const section of sections) {
        const category = PRODUCT_IMAGES_CONFIG.categories[section];
        const sets = parseSealedSets(await this.read(`${category}/sets`, abortSignal));
        for (const set of selectProductSets(entry.name, sets)) {
          candidateSets.push(set);
          candidates.push(
            ...parseSealedProducts(
              await this.read(`${category}/sets/${set.id}/sealed`, abortSignal),
              section,
            ),
          );
        }
      }
      matches.set(
        normalizeProductName(entry.name),
        rankSealedProducts(entry.name, candidates, candidateSets),
      );
    }
    abortSignal.throwIfAborted();
    return matches;
  }

  private async read(path: string, abortSignal: AbortSignal): Promise<unknown> {
    abortSignal.throwIfAborted();
    if (this.cache.has(path)) return this.cache.get(path);
    const response = await fetch(`${PRODUCT_IMAGES_CONFIG.apiUrl}/${path}`, {
      credentials: 'omit',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.any([
        abortSignal,
        AbortSignal.timeout(PRODUCT_IMAGES_CONFIG.requestTimeoutMs),
      ]),
    });
    if (!response.ok) throw new Error(`IMAGES_${response.status}`);
    const payload: unknown = await response.json();
    abortSignal.throwIfAborted();
    if (path.endsWith('/sealed')) parseSealedProducts(payload, CATALOG_SECTIONS[0]);
    else parseSealedSets(payload);
    this.cache.set(path, payload);
    return payload;
  }
}
