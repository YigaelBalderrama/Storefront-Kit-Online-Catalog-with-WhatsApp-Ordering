import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '../../../../core/auth/auth.service';
import { Event } from '../../models/event';
import { EVENTS_SOURCE, SPECIAL_EVENTS_SOURCE } from '../../services/event';
import { EventClock } from '../../services/event-clock';
import { EventPage } from './event-page';

const admin = signal(false);
const now = signal(new Date('2026-12-01T14:00:00Z'));
const events: readonly Event[] = [
  {
    id: 'late',
    name: 'Tarde',
    days: ['tuesday'],
    time: '18:00',
    format: 'standard',
    description: 'Evento de tarde',
    image: '',
    imageLogo: '/images/mug.svg',
  },
  {
    id: 'passed',
    name: 'Ya pasó',
    days: ['tuesday'],
    time: '09:00',
    format: 'commander',
    description: 'Próxima semana',
    image: '',
    imageLogo: '/images/mug.svg',
  },
  {
    id: 'early',
    name: 'Temprano',
    days: ['tuesday'],
    time: '11:00',
    format: 'standard',
    description: 'Evento temprano',
    image: '',
    imageLogo: '/images/mug.svg',
  },
  {
    id: 'tomorrow',
    name: 'Mañana',
    days: ['wednesday'],
    time: '08:00',
    format: 'duel',
    description: 'Mañana',
    image: '',
    imageLogo: '/images/mug.svg',
  },
  {
    id: 'unknown',
    name: 'Sin fecha',
    days: [],
    format: 'league',
    description: 'Pendiente',
    image: '',
    imageLogo: '/images/mug.svg',
  },
];

beforeEach(() => {
  admin.set(false);
  now.set(new Date('2026-12-01T14:00:00Z'));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'eventos', component: EventPage }]),
      { provide: AuthService, useValue: { isAdmin: admin, validateSession: () => true } },
      { provide: EventClock, useValue: { now } },
      { provide: EVENTS_SOURCE, useValue: events },
      { provide: SPECIAL_EVENTS_SOURCE, useValue: [] },
    ],
  });
});

async function page(url = '/eventos') {
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  return harness;
}

describe('Event agenda', () => {
  it('shows creation only for an administrator', async () => {
    const harness = await page();
    expect(harness.routeNativeElement?.querySelector('a[href="/eventos/crear"]')).toBeNull();
    admin.set(true);
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelector('a[href="/eventos/crear"]')).not.toBeNull();
  });

  it('groups today and upcoming events in schedule order, with unconfirmed dates last', async () => {
    const harness = await page();
    const element = harness.routeNativeElement!;
    const names = [...element.querySelectorAll('app-event-card h2')].map((node) =>
      node.textContent?.trim(),
    );
    expect(names).toEqual(['Temprano', 'Tarde', 'Mañana', 'Ya pasó', 'Sin fecha']);
    expect(element.querySelector('[aria-labelledby="events-today"]')?.textContent).not.toContain(
      'Ya pasó',
    );
    expect(element.querySelector('[aria-labelledby="events-unconfirmed"]')?.textContent).toContain(
      'Fecha sin confirmar',
    );
    expect(element.querySelectorAll('[role="listitem"]')).toHaveLength(events.length);
  });

  it('combines shareable day and format filters and restores them on navigation', async () => {
    const harness = await page('/eventos?dia=tuesday&formato=standard');
    expect(harness.routeNativeElement?.querySelectorAll('app-event-card')).toHaveLength(2);
    await harness.navigateByUrl('/eventos?dia=wednesday&formato=duel');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelectorAll('app-event-card')).toHaveLength(1);
    expect(harness.routeNativeElement?.textContent).toContain('Mañana');
  });

  it('handles empty results and clears both filters', async () => {
    const harness = await page('/eventos?dia=monday&formato=standard');
    expect(harness.routeNativeElement?.querySelector('[role="status"]')?.textContent).toContain(
      'No hay eventos disponibles',
    );
    harness.routeNativeElement
      ?.querySelector<HTMLButtonElement>('.event-page__filters button')
      ?.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/eventos');
    expect(harness.routeNativeElement?.querySelectorAll('app-event-card')).toHaveLength(
      events.length,
    );
  });

  it('uses safe defaults for unknown filter values', async () => {
    const harness = await page('/eventos?dia=invalid&formato=invalid');
    expect(harness.routeNativeElement?.querySelectorAll('app-event-card')).toHaveLength(
      events.length,
    );
  });

  it('updates the today filter as the clock passes an event and crosses midnight', async () => {
    const harness = await page('/eventos?dia=today');
    expect(harness.routeNativeElement?.querySelectorAll('app-event-card')).toHaveLength(2);
    now.set(new Date('2026-12-01T16:00:00Z'));
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.querySelectorAll('app-event-card')).toHaveLength(1);
    now.set(new Date('2026-12-02T04:00:00Z'));
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.textContent).toContain('Mañana');
    expect(harness.routeNativeElement?.querySelectorAll('app-event-card')).toHaveLength(1);
  });
});
