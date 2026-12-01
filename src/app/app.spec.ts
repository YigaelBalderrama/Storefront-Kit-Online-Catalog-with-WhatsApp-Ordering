import { formatEventDays } from './features/event/mappers/event-days';
import { signal } from '@angular/core';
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
import { EventCard } from './features/event/components/event-card/event-card';
import { EVENTS } from './features/event/data/events';
import { Event as StoreEvent } from './features/event/models/event';
import { EventPage } from './features/event/pages/event-page/event-page';
import { EventService } from './features/event/services/event';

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

describe('Features / Events', () => {
  describe('EventCard', () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({ imports: [EventCard] }).compileComponents();
    });

    it('creates with an event', async () => {
      const event: StoreEvent = EVENTS[0];
      const fixture = TestBed.createComponent(EventCard);
      fixture.componentRef.setInput('event', event);
      await fixture.whenStable();

      expect(fixture.componentInstance).toBeTruthy();
    });

    it('displays the event title, day, description, and logo', async () => {
      const event: StoreEvent = EVENTS[0];
      const fixture = TestBed.createComponent(EventCard);
      fixture.componentRef.setInput('event', event);
      await fixture.whenStable();

      const element: HTMLElement = fixture.nativeElement;
      expect(element.querySelector('h2')?.textContent?.trim()).toBe(event.name);
      expect(element.querySelector('mat-card-subtitle')?.textContent).toContain(
        formatEventDays(event.days),
      );
      expect(element.querySelector('mat-card-content')?.textContent).toContain(event.description);
      expect(
        element.querySelector<HTMLImageElement>('.event-card__logo')?.getAttribute('src'),
      ).toBe(event.imageLogo);
    });

    it('renders the event image with its source and descriptive alt text', async () => {
      const event: StoreEvent = EVENTS[0];
      const fixture = TestBed.createComponent(EventCard);
      fixture.componentRef.setInput('event', event);
      await fixture.whenStable();

      const image = (fixture.nativeElement as HTMLElement).querySelector<HTMLImageElement>(
        '.event-card__image',
      );
      expect(image?.getAttribute('src')).toBe(event.image);
      expect(image?.getAttribute('alt')).toContain(event.name);
    });

    it('shows the placeholder when the event has no main image', async () => {
      const eventWithoutImage: StoreEvent = { ...EVENTS[0], image: '' };
      const fixture = TestBed.createComponent(EventCard);
      fixture.componentRef.setInput('event', eventWithoutImage);
      await fixture.whenStable();

      const element: HTMLElement = fixture.nativeElement;
      expect(element.querySelector('.event-card__placeholder')).not.toBeNull();
      expect(element.querySelector('.event-card__image')).toBeNull();
    });

    it('updates the DOM when the event input changes', async () => {
      const fixture = TestBed.createComponent(EventCard);
      fixture.componentRef.setInput('event', EVENTS[0]);
      await fixture.whenStable();

      fixture.componentRef.setInput('event', EVENTS[1]);
      await fixture.whenStable();

      const element: HTMLElement = fixture.nativeElement;
      expect(element.querySelector('h2')?.textContent?.trim()).toBe(EVENTS[1].name);
      expect(element.querySelector('mat-card-subtitle')?.textContent).toContain(
        formatEventDays(EVENTS[1].days),
      );
    });
  });

  describe('EventPage', () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [EventPage],
        providers: [
          provideRouter([]),
          {
            provide: AuthService,
            useValue: { isAdmin: () => false, validateSession: () => false },
          },
        ],
      }).compileComponents();
    });

    it('creates', async () => {
      const fixture = TestBed.createComponent(EventPage);
      await fixture.whenStable();

      expect(fixture.componentInstance).toBeTruthy();
    });

    it('renders one event card per event in the list', async () => {
      const fixture = TestBed.createComponent(EventPage);
      await fixture.whenStable();

      expect(
        (fixture.nativeElement as HTMLElement).querySelectorAll('.event-page__grid app-event-card'),
      ).toHaveLength(EVENTS.length + TestBed.inject(EventService).specialCount());
    });

    it('renders every regular and special event exactly once', async () => {
      const fixture = TestBed.createComponent(EventPage);
      await fixture.whenStable();
      const cards = (fixture.nativeElement as HTMLElement).querySelectorAll(
        '.event-page__grid app-event-card',
      );
      const names = [...cards].map((card) => card.querySelector('h2')?.textContent?.trim()).sort();
      const service = TestBed.inject(EventService);
      expect(names).toEqual(
        [...service.events(), ...service.specialEvents()].map((event) => event.name).sort(),
      );
    });

    it('shows the empty state without event cards when its list is empty', async () => {
      TestBed.overrideProvider(EventService, {
        useValue: {
          events: signal<readonly StoreEvent[]>([]).asReadonly(),
          specialEvents: signal<readonly StoreEvent[]>([]).asReadonly(),
        },
      });
      const fixture = TestBed.createComponent(EventPage);
      await fixture.whenStable();

      const element: HTMLElement = fixture.nativeElement;
      expect(element.querySelectorAll('.event-page__grid app-event-card')).toHaveLength(0);
      expect(element.querySelector('[role="status"]')?.textContent).toContain(
        'No hay eventos disponibles',
      );
    });

    it('uses list and listitem semantics', async () => {
      const fixture = TestBed.createComponent(EventPage);
      await fixture.whenStable();

      const element: HTMLElement = fixture.nativeElement;
      expect(element.querySelector('[role="list"]')).not.toBeNull();
      expect(element.querySelectorAll('[role="listitem"]')).toHaveLength(
        EVENTS.length + TestBed.inject(EventService).specialCount(),
      );
    });
  });
});
