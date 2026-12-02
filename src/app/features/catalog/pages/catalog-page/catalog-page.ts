import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatSidenavModule } from '@angular/material/sidenav';
import { IconButton } from '../../../../shared/components/icon-button/icon-button';
import { Cart } from '../../../cart';
import { Paginator } from '../../../../shared/components/paginator/paginator';
import { CATALOG_CONFIG } from '../../catalog.config';
import { ProductCard } from '../../components/product-card/product-card';
import { SidebarComponent } from '../../components/sidebar/sidebar.component';
import { Catalog } from '../../services/catalog';
import { CATALOG_COPY } from '../../catalog.copy';
import { resolveCatalogSection } from '../../models/catalog-section';

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'catalog-sidebar-collapsed';

function readSidebarCollapsedState(): boolean {
  try {
    return (
      typeof localStorage !== 'undefined' &&
      localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true'
    );
  } catch {
    return false;
  }
}

@Component({
  selector: 'app-catalog-page',
  imports: [
    ProductCard,
    IconButton,
    Paginator,
    SidebarComponent,
    MatFormFieldModule,
    MatSelectModule,
    MatSidenavModule,
  ],
  templateUrl: './catalog-page.html',
  styleUrl: './catalog-page.scss',
})
export class CatalogPage {
  protected readonly priorityImageCount = CATALOG_CONFIG.priorityImageCount;
  protected readonly catalog = inject(Catalog);
  protected readonly cart = inject(Cart);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly query = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap,
  });
  protected readonly categories = this.catalog.sections;
  protected readonly selectedCategories = computed(() => {
    const requested = this.query().getAll('seccion');
    if (!requested.length) return this.categories();
    if (requested.every((value) => value === '')) return [];
    const normalized = requested.map((section) =>
      resolveCatalogSection(section, this.categories()),
    );
    const selected = this.categories().filter((category) =>
      normalized.some((value) => value === category),
    );
    return selected.length ? selected : this.categories();
  });
  protected readonly allSelected = computed(
    () =>
      this.categories().length > 0 && this.selectedCategories().length === this.categories().length,
  );
  protected readonly resultsTitle = computed(() =>
    this.allSelected()
      ? CATALOG_COPY.catalog
      : this.selectedCategories().join(', ') || CATALOG_COPY.noSections,
  );
  protected readonly filtered = computed(() =>
    this.cart
      .availableProducts()
      .filter((product) =>
        this.selectedCategories().some(
          (category) =>
            product.category === category ||
            resolveCatalogSection(product.category, this.categories()) === category,
        ),
      ),
  );
  protected readonly sizes = computed(() => {
    const total = this.filtered().length;
    return total > 0
      ? [...new Set(CATALOG_CONFIG.pageSizes.map((size) => Math.min(size, total)))]
      : [];
  });
  protected readonly size = computed(() => {
    const size = Number(this.query().get('cantidad'));
    return (
      this.sizes().find((option) => option === size) ?? this.sizes()[0] ?? CATALOG_CONFIG.pageSize
    );
  });
  protected readonly page = computed(() => {
    const requested = Number(this.query().get('pagina'));
    const last = Math.max(1, Math.ceil(this.filtered().length / this.size()));
    return Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, last) : 1;
  });
  protected readonly products = computed(() =>
    this.filtered().slice((this.page() - 1) * this.size(), this.page() * this.size()),
  );
  protected readonly message = signal('');
  protected readonly sidebarCollapsed = signal(readSidebarCollapsedState());
  protected readonly sidebarInlineSize = computed(() =>
    this.sidebarCollapsed()
      ? 'var(--catalog-sidebar-collapsed-width)'
      : 'var(--catalog-sidebar-width)',
  );
  protected readonly skipLink = computed(() => {
    const queryParams = Object.fromEntries(
      this.query().keys.map((key) => [key, this.query().getAll(key)]),
    );
    return this.router.serializeUrl(
      this.router.createUrlTree([], { relativeTo: this.route, queryParams, fragment: 'products' }),
    );
  });
  protected readonly copy = CATALOG_COPY;

  protected changePage(page: number, size: number = this.size()): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { pagina: page, cantidad: size },
      queryParamsHandling: 'merge',
    });
  }

  protected add(id: string): void {
    this.message.set(this.cart.add(id) ? this.copy.added : this.copy.stockError);
  }

  protected changeCategory(category: string, checked: boolean): void {
    const selected = new Set(this.selectedCategories());
    if (checked) selected.add(category);
    else selected.delete(category);
    this.changeCategories(this.categories().filter((value) => selected.has(value)));
  }

  protected selectAll(checked: boolean): void {
    this.changeCategories(checked ? this.categories() : []);
  }

  protected changeSidebarCollapsed(collapsed: boolean): void {
    this.sidebarCollapsed.set(collapsed);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(collapsed));
      }
    } catch {
      return;
    }
  }

  private changeCategories(categories: readonly string[]): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        seccion:
          categories.length === this.categories().length
            ? null
            : categories.length
              ? categories
              : '',
        pagina: 1,
      },
      queryParamsHandling: 'merge',
    });
  }
}
