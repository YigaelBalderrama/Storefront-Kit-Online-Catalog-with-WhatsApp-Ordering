import { Provider, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Event } from '../../models/event';
import { EventService } from '../../services/event';
import { AuthService } from '../../../../core/auth/auth.service';
import { SpecialEvents } from './special-events';

async function createSpecialEvents(providers: Provider[] = []) {
  await TestBed.configureTestingModule({
    imports: [SpecialEvents],
    providers: [{ provide: AuthService, useValue: { isAdmin: () => false } }, ...providers],
  }).compileComponents();
  const fixture = TestBed.createComponent(SpecialEvents);
  await fixture.whenStable();
  return fixture;
}

describe('SpecialEvents', () => {
  it('renders one event card per special event in the service', async () => {
    const fixture = await createSpecialEvents();
    const service = TestBed.inject(EventService);

    expect((fixture.nativeElement as HTMLElement).querySelectorAll('app-event-card')).toHaveLength(
      service.specialCount(),
    );
  });

  it('shows the empty state when the service has no special events', async () => {
    const emptyService = { specialEvents: signal<readonly Event[]>([]).asReadonly() };
    const fixture = await createSpecialEvents([{ provide: EventService, useValue: emptyService }]);
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelectorAll('app-event-card')).toHaveLength(0);
    expect(element.querySelector('[role="status"]')?.textContent).toContain(
      'No hay eventos especiales disponibles',
    );
  });

  it('renders the section heading before its list', async () => {
    const fixture = await createSpecialEvents();
    const section = (fixture.nativeElement as HTMLElement).querySelector('section');
    const heading = section?.querySelector('h2');
    const list = section?.querySelector('ul');

    expect(heading?.textContent?.trim()).toBe('Eventos especiales');
    expect(
      heading && list && heading.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
