import { AuthService } from './core/auth/auth.service';
import { provideAppConfig } from './core/config/app-config';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Catalog } from './features/catalog';
import { Cart } from './features/cart';
import { MOCK_ACCESS_TOKEN } from './core/auth/mock-auth.fixture';
import { Router } from '@angular/router';
import { routes } from './app.routes';
import { appConfig } from './app.config';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        ...appConfig.providers,
        provideRouter(routes),
        provideAppConfig({
          apiBaseUrl: '/api',
          useMockBackend: true,
          mockLatencyMs: 0,
          tokenStorageKey: 'test-token',
        }),
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('opens the public catalog without a session', async () => {
    const harness = await RouterTestingHarness.create('/catalogo');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Encuentra tu próximo favorito',
    );
    expect(harness.routeNativeElement?.querySelectorAll('app-product-card').length).toBe(3);
    expect(harness.routeNativeElement?.textContent).toContain('Página 1 de 2');
    await harness.navigateByUrl('/catalogo?pagina=2&cantidad=3');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.textContent).toContain('Agotado');
    expect(harness.routeNativeElement?.textContent).toContain('Página 2 de 2');
  });

  it('filters sections from the URL and handles an unknown section', async () => {
    const harness = await RouterTestingHarness.create('/catalogo?seccion=Hogar&pagina=9');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelectorAll('app-product-card').length).toBe(2);
    expect(harness.routeNativeElement?.querySelector('#products-title')?.textContent).toBe('Hogar');
    expect(harness.routeNativeElement?.querySelector('app-paginator')).toBeNull();
    await harness.navigateByUrl('/catalogo?seccion=unknown');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelectorAll('app-product-card').length).toBe(3);
    expect(harness.routeNativeElement?.querySelector('#products-title')?.textContent).toBe(
      'Todos los productos',
    );
  });

  it('combines categories and supports clearing and selecting all categories', async () => {
    const harness = await RouterTestingHarness.create('/catalogo?seccion=Hogar&seccion=Moda');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelectorAll('app-product-card').length).toBe(3);
    expect(harness.routeNativeElement?.querySelector('#products-title')?.textContent).toBe(
      'Hogar, Moda',
    );
    const all = harness.routeNativeElement?.querySelector<HTMLInputElement>('mat-checkbox input');
    expect(all?.indeterminate).toBe(true);
    all?.click();
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelector('#products-title')?.textContent).toBe(
      'Todos los productos',
    );
    all?.click();
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelectorAll('app-product-card').length).toBe(0);
    expect(harness.routeNativeElement?.textContent).toContain('Selecciona una o más secciones');
    await harness.navigateByUrl('/catalogo?seccion=');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelectorAll('app-product-card').length).toBe(0);
  });
  it('requires an administrator session and preserves the requested admin URL', async () => {
    const harness = await RouterTestingHarness.create('/admin');
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fadmin');
    await TestBed.inject(AuthService).login('admin@example.com', 'Admin123!');
    await harness.navigateByUrl('/admin');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Administrar catálogo',
    );
  });

  it('rejects authenticated users without an administrator role', async () => {
    const parts = MOCK_ACCESS_TOKEN.split('.');
    const payload = JSON.parse(atob(parts[1]));
    payload.role = 'customer';
    parts[1] = btoa(JSON.stringify(payload)).replace(/=+$/, '');
    localStorage.setItem('test-token', parts.join('.'));
    const harness = await RouterTestingHarness.create('/admin');
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/catalogo');
  });

  it('hides catalog prices and cart totals when disabled by an administrator', async () => {
    await TestBed.inject(AuthService).login('admin@example.com', 'Admin123!');
    const harness = await RouterTestingHarness.create('/catalogo');
    await harness.fixture.whenStable();
    TestBed.inject(Catalog).setPricesVisible(false);
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.textContent).toContain('Precio a consultar');
    expect(harness.routeNativeElement?.textContent).not.toMatch(/Bs/);
    TestBed.inject(Cart).add('backpack');
    await harness.navigateByUrl('/carrito');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.textContent).toContain('Precios y total a consultar');
    expect(harness.routeNativeElement?.textContent).not.toMatch(/Bs/);
    TestBed.inject(Catalog).setPricesVisible(true);
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.textContent).toContain('Bs');
  });
});
