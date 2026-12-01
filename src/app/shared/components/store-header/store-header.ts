import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { Component, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonModule } from '@angular/material/button';
import { STORE_HEADER_COPY } from './store-header.copy';
@Component({
  selector: 'app-store-header',
  imports: [
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatTooltipModule,
    MatMenuModule,
    MatIconModule,
  ],
  templateUrl: './store-header.html',
  styleUrl: './store-header.scss',
})
export class StoreHeader {
  private readonly router = inject(Router);
  private readonly onCatalog = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.isCatalogRoute()),
    ),
    { initialValue: this.isCatalogRoute() },
  );
  readonly logout = output<void>();
  readonly count = input.required<number>();
  readonly authenticated = input(false);
  readonly admin = input(false);
  protected readonly showCatalog = computed(() => this.authenticated() || !this.onCatalog());
  protected readonly copy = STORE_HEADER_COPY;

  private isCatalogRoute(): boolean {
    return this.router.isActive('/catalogo', {
      paths: 'subset',
      queryParams: 'ignored',
      matrixParams: 'ignored',
      fragment: 'ignored',
    });
  }
}
