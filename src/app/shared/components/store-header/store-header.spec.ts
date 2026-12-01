import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { MatTooltip } from '@angular/material/tooltip';
import { AuthService } from '../../../core/auth/auth.service';
import { routes } from '../../../app.routes';
import { StoreHeader } from './store-header';

describe('StoreHeader event link', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StoreHeader],
      providers: [
        provideRouter(routes),
        { provide: AuthService, useValue: { validateSession: () => true, isAdmin: () => false } },
      ],
    }).compileComponents();
  });

  async function createHeader() {
    const fixture = TestBed.createComponent(StoreHeader);
    fixture.componentRef.setInput('count', 0);
    await fixture.whenStable();
    return fixture;
  }

  it('hides the catalog icon for guests in the catalog and restores it after navigation', async () => {
    const fixture = await createHeader();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/catalogo?pagina=2#products');
    await fixture.whenStable();
    const catalogLink = () =>
      (fixture.nativeElement as HTMLElement).querySelector('a[aria-label="Catálogo"]');
    expect(catalogLink()).toBeNull();
    await router.navigateByUrl('/eventos');
    await fixture.whenStable();
    expect(catalogLink()?.querySelector('mat-icon')?.textContent?.trim()).toBe('storefront');
    await router.navigateByUrl('/catalogo');
    fixture.componentRef.setInput('authenticated', true);
    await fixture.whenStable();
    expect(catalogLink()).not.toBeNull();
    fixture.componentRef.setInput('authenticated', false);
    await fixture.whenStable();
    expect(catalogLink()).toBeNull();
  });

  it('orders navigation icons and applies the shared alignment to login', async () => {
    const fixture = await createHeader();
    const actions = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.store-header__actions > a'),
    );
    expect(actions.map((action) => action.getAttribute('href'))).toEqual([
      '/eventos',
      '/catalogo',
      '/carrito',
      '/contactos',
      '/login',
    ]);
    expect(actions.at(-1)?.classList.contains('store-header__action')).toBe(true);
    expect(actions.at(-1)?.classList.contains('store-header__action--session')).toBe(true);
  });

  it('navigates directly to /eventos without opening an overlay', async () => {
    const fixture = await createHeader();
    const eventsLink = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>(
      'a[aria-label="Eventos"]',
    );

    expect(eventsLink?.getAttribute('href')).toBe('/eventos');
    expect(
      fixture.debugElement.query(By.css('a[aria-label="Eventos"]')).injector.get(MatTooltip)
        .message,
    ).toBe('Eventos');
    expect(eventsLink?.hasAttribute('aria-haspopup')).toBe(false);

    eventsLink?.click();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/eventos');
    expect(eventsLink?.classList.contains('store-header__action--active')).toBe(true);
    expect(eventsLink?.getAttribute('aria-current')).toBe('page');
  });

  it.each([false, true])(
    'shows the Material event icon when authenticated=%s',
    async (authenticated) => {
      const fixture = await createHeader();
      fixture.componentRef.setInput('authenticated', authenticated);
      fixture.componentRef.setInput('admin', false);
      await fixture.whenStable();
      const link = (fixture.nativeElement as HTMLElement).querySelector('a[aria-label="Eventos"]');
      expect(link?.querySelector('mat-icon')?.textContent?.trim()).toBe('event');
      expect(link?.querySelector('svg')).toBeNull();
      expect(link?.classList.contains('store-header__action')).toBe(true);
      const contactLink = (fixture.nativeElement as HTMLElement).querySelector(
        'a[aria-label="Contactos"]',
      );
      expect(contactLink?.getAttribute('href')).toBe('/contactos');
      expect(contactLink?.querySelector('mat-icon')?.textContent?.trim()).toBe('contact_support');
    },
  );
});
