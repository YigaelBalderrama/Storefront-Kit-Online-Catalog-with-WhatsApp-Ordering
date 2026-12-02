import { DestroyRef, Injectable, computed, inject, resource, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { CATALOG_COPY } from '../catalog.copy';
import { ProductImages } from './product-images';
import { RestockEntry } from '../models/restock-entry';
import { CATALOG_SECTIONS, mergeCatalogSections } from '../models/catalog-section';
import {
  Inventory,
  INVENTORY_STORAGE_KEY,
  INVENTORY_VERSION,
  isRestockEntry,
  isStock,
  normalizeProductName,
  parseInventory,
} from '../models/inventory';

@Injectable({ providedIn: 'root' })
export class Catalog {
  private readonly auth = inject(AuthService);
  private readonly productImages = inject(ProductImages);
  private readonly restoreWarningState = signal(false);
  private storageSnapshot: string | null = null;
  private readonly inventoryResource = resource({
    loader: async ({ abortSignal }): Promise<Inventory> => {
      const { PRODUCTS } = await import('../data/products');
      abortSignal.throwIfAborted();
      this.restoreWarningState.set(false);
      try {
        this.storageSnapshot = localStorage.getItem(INVENTORY_STORAGE_KEY);
        if (this.storageSnapshot !== null)
          return this.resolveDefaultImages(parseInventory(this.storageSnapshot));
      } catch {
        this.restoreWarningState.set(true);
      }
      return this.resolveDefaultImages({
        version: INVENTORY_VERSION,
        products: PRODUCTS,
        pricesVisible: true,
      });
    },
  });
  readonly products = computed(() =>
    this.inventoryResource.hasValue() ? this.inventoryResource.value().products : [],
  );
  readonly pricesVisible = computed(
    () => this.inventoryResource.hasValue() && this.inventoryResource.value().pricesVisible,
  );
  readonly sections = computed(() =>
    this.inventoryResource.hasValue()
      ? (this.inventoryResource.value().sections ?? CATALOG_SECTIONS)
      : CATALOG_SECTIONS,
  );
  readonly restoreWarning = this.restoreWarningState.asReadonly();
  readonly loading = this.inventoryResource.isLoading;
  readonly error = this.inventoryResource.error;

  constructor() {
    const onStorage = (event: StorageEvent) => {
      if (event.key === INVENTORY_STORAGE_KEY || event.key === null) this.retry();
    };
    window.addEventListener('storage', onStorage);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', onStorage));
  }

  restock(entries: readonly RestockEntry[]): void {
    const inventory = this.writableInventory();
    if (!entries.length) throw new Error('EMPTY_IMPORT');
    const sections = mergeCatalogSections(
      inventory.sections ?? CATALOG_SECTIONS,
      entries.flatMap((entry) => (entry.category ? [entry.category] : [])),
    );
    const names = new Set<string>();
    const products = new Map(
      inventory.products.map((product) => [normalizeProductName(product.name), product]),
    );
    for (const entry of entries) {
      if (!isRestockEntry(entry)) throw new Error('INVALID_IMPORT');
      const key = normalizeProductName(entry.name);
      if (names.has(key)) throw new Error('DUPLICATE_PRODUCT');
      names.add(key);
      const existing = products.get(key);
      const stock = (existing?.stock ?? 0) + entry.quantity;
      if (!isStock(stock)) throw new Error('INVALID_STOCK');
      const details = entry.sealedProduct
        ? {
            sealedProduct: entry.sealedProduct,
            scryfall: undefined,
            image: entry.sealedProduct.image,
            category: entry.sealedProduct.category,
            description: CATALOG_COPY.newDescription,
          }
        : entry.scryfall
          ? {
              sealedProduct: undefined,
              scryfall: entry.scryfall,
              image: entry.scryfall.image,
              category: CATALOG_COPY.magicCategory,
              description: [entry.scryfall.typeLine, entry.scryfall.oracleText]
                .filter(Boolean)
                .join('\n\n'),
            }
          : {};
      const categoryValue = entry.category?.trim()
        ? entry.category
        : (details.category ?? existing?.category);
      const category = this.productImages.normalizeSection(categoryValue);
      const section = category !== undefined ? { category } : {};
      const categoryChanged =
        existing !== undefined &&
        entry.category !== undefined &&
        entry.category !== '' &&
        category !== existing.category;
      const image =
        details.image ??
        (existing
          ? categoryChanged
            ? this.productImages.resolve(category)
            : this.productImages.resolveExisting(existing.image, category)
          : this.productImages.resolve(category));
      products.set(
        key,
        existing
          ? { ...existing, ...details, ...section, image, stock, price: entry.price }
          : {
              id: crypto.randomUUID(),
              name: entry.name.trim().replace(/\s+/g, ' '),
              description: CATALOG_COPY.newDescription,
              category: CATALOG_COPY.newCategory,
              image,
              price: entry.price,
              stock,
              isNew: true,
              ...details,
              ...section,
            },
      );
    }
    this.save({
      ...inventory,
      sections,
      products: [...products.values()].map((product) => ({
        ...product,
        category: this.productImages.normalizeSection(product.category) ?? product.category,
      })),
    });
  }

  setPricesVisible(pricesVisible: boolean): void {
    this.save({ ...this.writableInventory(), pricesVisible });
  }

  retry(): void {
    this.inventoryResource.reload();
  }

  private writableInventory(): Inventory {
    if (!this.auth.validateSession() || !this.auth.isAdmin()) throw new Error('ADMIN_REQUIRED');
    if (this.loading() || this.error() || !this.inventoryResource.hasValue())
      throw new Error('CATALOG_NOT_READY');
    return this.inventoryResource.value();
  }

  private save(inventory: Inventory): void {
    if (localStorage.getItem(INVENTORY_STORAGE_KEY) !== this.storageSnapshot) {
      this.retry();
      throw new Error('INVENTORY_CHANGED');
    }
    const serialized = JSON.stringify(inventory);
    localStorage.setItem(INVENTORY_STORAGE_KEY, serialized);
    this.storageSnapshot = serialized;
    this.inventoryResource.set(inventory);
    this.restoreWarningState.set(false);
  }

  private resolveDefaultImages(inventory: Inventory): Inventory {
    return {
      ...inventory,
      products: inventory.products.map((product) => ({
        ...product,
        image: this.productImages.resolveExisting(product.image, product.category),
      })),
    };
  }
}
