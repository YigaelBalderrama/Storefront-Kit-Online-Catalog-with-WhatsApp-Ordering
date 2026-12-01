import { CurrencyPipe } from '@angular/common';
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
import { Catalog, isStock, normalizeProductName } from '../../../catalog';
import { STORE_CONFIG } from '../../../../core/config/store.config';
import { ADMIN_COPY } from '../../admin.copy';
import { ADMIN_IMPORT_CONFIG } from '../../admin.config';
import { ExcelImport } from '../../services/excel-import';

@Component({
  imports: [CurrencyPipe, RouterLink, MatButtonModule, MatSlideToggleModule],
  selector: 'app-admin-page',
  styleUrl: './admin-page.scss',
  templateUrl: './admin-page.html',
})
export class AdminPage {
  private readonly fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  protected readonly catalog = inject(Catalog);
  private readonly excel = inject(ExcelImport);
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
  protected readonly preview = computed(() => {
    const products = new Map(
      this.catalog.products().map((product) => [normalizeProductName(product.name), product]),
    );
    return (this.result()?.entries ?? []).map((entry) => {
      const existing = products.get(normalizeProductName(entry.name));
      const currentStock = existing?.stock ?? 0;
      return {
        ...entry,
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
      !this.saving() &&
      this.preview().length > 0 &&
      !this.result()?.issues.length &&
      !this.overflow(),
  );

  protected selectFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.message.set('');
    this.saveError.set('');
    this.file.set(file);
    input.value = '';
  }

  protected discard(): void {
    this.file.set(undefined);
    this.saveError.set('');
    this.fileInput()?.nativeElement.focus();
  }

  protected apply(): void {
    if (!this.canApply()) return;
    this.save(() => {
      this.catalog.restock(this.result()!.entries);
      this.file.set(undefined);
    }, this.copy.success);
    if (!this.file()) this.fileInput()?.nativeElement.focus();
  }

  protected togglePrices(event: MatSlideToggleChange): void {
    this.save(() => this.catalog.setPricesVisible(event.checked), this.copy.visibilitySaved);
    event.source.checked = this.catalog.pricesVisible();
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
