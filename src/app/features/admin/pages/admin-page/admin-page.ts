import { CurrencyPipe, NgOptimizedImage } from '@angular/common';
import {
  Component,
  ElementRef,
  computed,
  inject,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleChange, MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import {
  Catalog,
  ProductImages,
  SealedProductImages,
  NEW_PRODUCT_IMAGE,
  parseCatalogSection,
  isStock,
  normalizeProductName,
} from '../../../catalog';
import { STORE_CONFIG } from '../../../../core/config/store.config';
import { ADMIN_COPY } from '../../admin.copy';
import { ADMIN_IMPORT_CONFIG } from '../../admin.config';
import { ExcelImport } from '../../services/excel-import';

@Component({
  imports: [
    CurrencyPipe,
    NgOptimizedImage,
    RouterLink,
    MatButtonModule,
    MatSlideToggleModule,
    MatFormFieldModule,
    MatSelectModule,
    MatIconModule,
  ],
  selector: 'app-admin-page',
  styleUrl: './admin-page.scss',
  templateUrl: './admin-page.html',
})
export class AdminPage {
  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  protected readonly catalog = inject(Catalog);
  private readonly excel = inject(ExcelImport);
  private readonly images = inject(SealedProductImages);
  private readonly productImages = inject(ProductImages);
  private readonly searchRequested = signal(false);
  private readonly imageSelections = signal<ReadonlyMap<string, number | null>>(new Map());
  protected readonly copy = ADMIN_COPY;
  protected readonly config = STORE_CONFIG;
  protected readonly importConfig = ADMIN_IMPORT_CONFIG;
  protected readonly file = signal<File | undefined>(undefined);
  protected readonly saving = signal(false);
  protected readonly message = signal('');
  protected readonly saveError = signal('');
  protected readonly imported = resource({
    params: () => this.file(),
    loader: ({ params, abortSignal }) => this.excel.read(params, abortSignal),
  });
  protected readonly result = computed(() =>
    this.imported.hasValue() ? this.imported.value() : undefined,
  );
  protected readonly readError = computed(() => this.imported.error()?.message ?? '');
  protected readonly blockingIssues = computed(() =>
    (this.result()?.issues ?? []).filter((issue) => issue.code !== 'section'),
  );
  protected readonly sectionWarnings = computed(() =>
    (this.result()?.issues ?? []).filter((issue) => issue.code === 'section'),
  );
  protected readonly imageSearch = resource({
    params: () => {
      const result = this.result();
      return this.searchRequested() && result?.entries.length && !this.blockingIssues().length
        ? result.entries.map((entry) => ({
            ...entry,
            category:
              entry.category ??
              parseCatalogSection(
                this.catalog
                  .products()
                  .find(
                    (product) =>
                      normalizeProductName(product.name) === normalizeProductName(entry.name),
                  )?.category,
              ),
          }))
        : undefined;
    },
    loader: ({ params, abortSignal }) => this.images.find(params, abortSignal),
  });
  protected readonly searchError = computed(() =>
    this.imageSearch.error()?.message === 'IMAGES_429'
      ? this.copy.imageRateLimit
      : this.copy.imageError,
  );
  protected readonly matchCount = computed(() =>
    this.imageSearch.hasValue()
      ? [...this.imageSearch.value().values()].filter((matches) => matches.length > 0).length
      : 0,
  );
  protected readonly preview = computed(() => {
    const entries = this.result()?.entries ?? [];
    const products = new Map(
      this.catalog.products().map((product) => [normalizeProductName(product.name), product]),
    );
    return entries.map((entry) => {
      const existing = products.get(normalizeProductName(entry.name));
      const category = entry.category?.trim()
        ? (this.productImages.normalizeSection(entry.category) ?? entry.category)
        : existing?.category;
      const currentStock = existing?.stock ?? 0;
      const candidates = this.imageSearch.hasValue()
        ? (this.imageSearch.value().get(normalizeProductName(entry.name)) ?? [])
        : [];
      const selectedId = this.imageSelections().get(entry.name);
      const sealedProduct =
        selectedId === null
          ? undefined
          : (candidates.find((candidate) => candidate.id === selectedId) ?? candidates[0]);
      const categoryChanged = category !== undefined && category !== existing?.category;
      return {
        ...entry,
        category,
        sectionLabel:
          category ?? sealedProduct?.category ?? existing?.category ?? this.copy.defaultSection,
        candidates,
        sealedProduct,
        image:
          sealedProduct?.image ??
          (existing && !categoryChanged
            ? this.productImages.resolveExisting(existing.image, category)
            : this.productImages.resolve(category)),
        currentStock,
        finalStock: currentStock + entry.quantity,
        isNew: !existing,
      };
    });
  });
  protected readonly newCount = computed(
    () => this.preview().filter((entry) => entry.isNew).length,
  );
  protected readonly overflow = computed(() =>
    this.preview().some((entry) => !isStock(entry.finalStock)),
  );
  protected readonly canApply = computed(
    () =>
      !this.catalog.loading() &&
      !this.catalog.error() &&
      !this.imported.isLoading() &&
      !this.imageSearch.isLoading() &&
      !this.saving() &&
      this.preview().length > 0 &&
      !this.blockingIssues().length &&
      !this.overflow(),
  );

  protected selectFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.message.set('');
    this.saveError.set('');
    this.searchRequested.set(false);
    this.imageSelections.set(new Map());
    this.file.set(file);
    input.value = '';
  }

  protected discard(): void {
    this.searchRequested.set(false);
    this.imageSelections.set(new Map());
    this.file.set(undefined);
    this.saveError.set('');
    this.fileInput()?.nativeElement.focus();
  }

  protected apply(): void {
    if (!this.canApply()) return;
    this.save(() => {
      this.catalog.restock(
        this.preview().map((entry) => ({
          name: entry.name,
          quantity: entry.quantity,
          price: entry.price,
          ...(entry.category ? { category: entry.category } : {}),
          ...(entry.sealedProduct ? { sealedProduct: entry.sealedProduct } : {}),
        })),
      );
      this.searchRequested.set(false);
      this.imageSelections.set(new Map());
      this.file.set(undefined);
    }, this.copy.success);
    if (!this.file()) this.fileInput()?.nativeElement.focus();
  }

  protected togglePrices(event: MatSlideToggleChange): void {
    this.save(() => this.catalog.setPricesVisible(event.checked), this.copy.visibilitySaved);
    event.source.checked = this.catalog.pricesVisible();
  }

  protected searchImages(): void {
    if (this.imageSearch.isLoading()) return;
    if (this.searchRequested()) this.imageSearch.reload();
    else this.searchRequested.set(true);
  }

  protected cancelSearch(): void {
    this.searchRequested.set(false);
    this.imageSelections.set(new Map());
  }

  protected selectImage(name: string, id: number | null): void {
    this.imageSelections.update((current) => new Map(current).set(name, id));
  }

  protected imageFailed(event: Event): void {
    const image = event.target as HTMLImageElement;
    if (image.getAttribute('src') !== NEW_PRODUCT_IMAGE) image.src = NEW_PRODUCT_IMAGE;
  }

  private save(command: () => void, message: string): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.saveError.set('');
    this.message.set('');
    try {
      command();
      this.message.set(message);
    } catch (error) {
      this.saveError.set(
        error instanceof Error && error.message === 'INVENTORY_CHANGED'
          ? this.copy.stale
          : this.copy.saveError,
      );
    } finally {
      this.saving.set(false);
    }
  }
}
