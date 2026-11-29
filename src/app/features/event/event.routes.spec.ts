import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '../../core/auth/auth.service';
import { routes } from '../../app.routes';
import { EventService } from './services/event';

describe('Event routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: AuthService, useValue: { validateSession: () => true } },
      ],
    });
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
      harness.routeNativeElement?.querySelectorAll('.special-events app-event-card'),
    ).toHaveLength(TestBed.inject(EventService).specialCount());
    expect(TestBed.inject(Router).url).toBe('/eventos');
  });
});
