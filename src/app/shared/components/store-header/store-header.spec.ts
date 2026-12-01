import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { MatTooltip } from '@angular/material/tooltip';
import { AuthService } from '../../../core/auth/auth.service';
import { routes } from '../../../app.routes';
import { StoreHeader } from './store-header';

describe('StoreHeader event link', () => {
  let authenticated = true;
  beforeEach(async () => {
    authenticated = true;
    await TestBed.configureTestingModule({
      imports: [StoreHeader],
      providers: [
        provideRouter(routes),
        {
          provide: AuthService,
          useValue: { validateSession: () => authenticated, isAdmin: () => true },
        },
      ],
    }).compileComponents();
  });

  async function createHeader() {
    const fixture = TestBed.createComponent(StoreHeader);
    fixture.componentRef.setInput('count', 0);
    await fixture.whenStable();
    return fixture;
  }

  it('keeps the catalog icon and brand visible and changes the selected route for guests', async () => {
    const fixture = await createHeader();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/catalogo?pagina=2#products');
    await fixture.whenStable();
    const catalogLink = () =>
      (fixture.nativeElement as HTMLElement).querySelector('a[aria-label="Catálogo"]');
    expect(catalogLink()?.getAttribute('aria-current')).toBe('page');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('.store-header__name')?.textContent,
    ).toContain('Dracarys');
    await router.navigateByUrl('/eventos');
    await fixture.whenStable();
    expect(catalogLink()?.querySelector('mat-icon')?.textContent?.trim()).toBe('storefront');
    expect(catalogLink()?.hasAttribute('aria-current')).toBe(false);
    await router.navigateByUrl('/catalogo');
    fixture.componentRef.setInput('authenticated', true);
    await fixture.whenStable();
    expect(catalogLink()).not.toBeNull();
    fixture.componentRef.setInput('authenticated', false);
    await fixture.whenStable();
    expect(catalogLink()?.getAttribute('aria-current')).toBe('page');
  });

  it.each([
    ['/catalogo?pagina=2#products', '/catalogo', true],
    ['/carrito', '/carrito', true],
    ['/contactos/editar', '/contactos', true],
    ['/eventos/crear', '/eventos', true],
    ['/admin', '/admin', true],
    ['/login?returnUrl=%2Fcarrito', '/login', false],
  ])('selects only the current navigation option for %s', async (url, path, loggedIn) => {
    authenticated = loggedIn;
    const fixture = await createHeader();
    fixture.componentRef.setInput('authenticated', loggedIn);
    fixture.componentRef.setInput('admin', loggedIn);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    const active = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '.store-header__actions > .store-header__action--active',
    );
    expect(active.length).toBe(1);
    expect(active[0].getAttribute('href')).toBe(path);
    expect(active[0].getAttribute('aria-current')).toBe('page');
  });

  it('selects the account menu trigger on the profile and clears it when leaving', async () => {
    const fixture = await createHeader();
    fixture.componentRef.setInput('authenticated', true);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/profile');
    await fixture.whenStable();
    const account = (fixture.nativeElement as HTMLElement).querySelector(
      'button[aria-label="Mi cuenta"]',
    );
    expect(account?.classList.contains('store-header__action--active')).toBe(true);
    expect(account?.getAttribute('aria-current')).toBe('page');
    await router.navigateByUrl('/catalogo');
    await fixture.whenStable();
    expect(account?.classList.contains('store-header__action--active')).toBe(false);
    expect(account?.hasAttribute('aria-current')).toBe(false);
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
