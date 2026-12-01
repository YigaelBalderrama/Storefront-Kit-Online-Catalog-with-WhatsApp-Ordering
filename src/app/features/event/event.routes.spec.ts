import { signal } from '@angular/core';
import { appConfig } from '../../app.config';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '../../core/auth/auth.service';
import { routes } from '../../app.routes';
import { EventService } from './services/event';

describe('Event routes', () => {
  const admin = signal(false);
  const authenticated = signal(false);
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));
    admin.set(false);
    authenticated.set(false);
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideRouter(routes),
        { provide: AuthService, useValue: { validateSession: authenticated, isAdmin: admin } },
      ],
    });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it('loads the event page at /eventos', async () => {
    const harness = await RouterTestingHarness.create('/eventos');
    await harness.fixture.whenStable();

    expect(harness.routeNativeElement?.tagName.toLowerCase()).toBe('app-event-page');
  });

  it('redirects /eventos/especial to the unified event page', async () => {
    const harness = await RouterTestingHarness.create('/eventos/especial');
    await harness.fixture.whenStable();

    expect(harness.routeNativeElement?.tagName.toLowerCase()).toBe('app-event-page');
    expect(
      harness.routeNativeElement?.querySelectorAll('.event-page__grid app-event-card'),
    ).toHaveLength(
      TestBed.inject(EventService).count() + TestBed.inject(EventService).specialCount(),
    );
    expect(TestBed.inject(Router).url).toBe('/eventos');
  });
  it('redirects guests from the create URL to login with a return URL', async () => {
    await RouterTestingHarness.create('/eventos/crear');
    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Feventos%2Fcrear');
  });
  it('rejects authenticated non-administrators from the create URL', async () => {
    authenticated.set(true);
    await RouterTestingHarness.create('/eventos/crear');
    expect(TestBed.inject(Router).url).toBe('/catalogo');
  });
  it('allows administrators to open the create form', async () => {
    authenticated.set(true);
    admin.set(true);
    const harness = await RouterTestingHarness.create('/eventos/crear');
    expect(harness.routeNativeElement?.tagName.toLowerCase()).toBe('app-event-form');
  });
});
