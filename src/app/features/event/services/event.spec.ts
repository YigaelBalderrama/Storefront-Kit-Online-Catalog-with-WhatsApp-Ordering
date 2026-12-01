import { Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../../core/auth/auth.service';
import { EVENTS } from '../data/events';
import { SPECIAL_EVENTS } from '../data/specialEvents';
import { EventService, EVENTS_SOURCE, SPECIAL_EVENTS_SOURCE } from './event';

function createService(providers: Provider[] = []): EventService {
  TestBed.configureTestingModule({
    providers: [
      EventService,
      { provide: AuthService, useValue: { validateSession: () => true, isAdmin: () => true } },
      ...providers,
    ],
  });
  return TestBed.inject(EventService);
}

describe('EventService', () => {
  it('requires a valid administrator session for writes', () => {
    const service = createService([
      { provide: AuthService, useValue: { validateSession: () => true, isAdmin: () => false } },
    ]);
    expect(() => service.add({ ...EVENTS[0], time: '14:30' })).toThrow('ADMIN_REQUIRED');
    expect(service.count()).toBe(EVENTS.length);
  });

  it('rejects an expired session even if its cached role is administrator', () => {
    const service = createService([
      { provide: AuthService, useValue: { validateSession: () => false, isAdmin: () => true } },
    ]);
    expect(() => service.add({ ...EVENTS[0], time: '14:30' })).toThrow('ADMIN_REQUIRED');
  });

  it('validates time and creates stable unique identities for events with the same name', () => {
    const service = createService();
    expect(() => service.add({ ...EVENTS[0], time: '25:00' })).toThrow('INVALID_EVENT');
    expect(() => service.add({ ...EVENTS[0], time: undefined })).toThrow('INVALID_EVENT');
    service.add({ ...EVENTS[0], time: '14:30' });
    service.add({ ...EVENTS[0], time: '15:30' });
    expect(service.events()[0].id).not.toBe(service.events()[1].id);
    expect(service.events()[0].time).toBe('15:30');
    expect(service.count()).toBe(EVENTS.length + 2);
  });
  it('creates', () => {
    expect(createService()).toBeTruthy();
  });

  it('exposes computed state for regular events', () => {
    const service = createService();

    expect(service.hasEvents()).toBe(true);
    expect(service.isEmpty()).toBe(false);
    expect(service.count()).toBe(EVENTS.length);
  });

  it('returns a copy of all regular events without exposing the source array', () => {
    const service = createService();
    const events = service.getAll();

    expect(events).toEqual(EVENTS);
    expect(events).not.toBe(EVENTS);
    expect(service.events()).not.toBe(EVENTS);
  });

  it('finds a regular event by id and returns undefined when it is absent', () => {
    const service = createService();

    expect(service.getById(EVENTS[0].id)).toEqual(EVENTS[0]);
    expect(service.getById('missing-event')).toBeUndefined();
  });

  it('exposes computed state for special events', () => {
    const service = createService();

    expect(service.hasSpecialEvents()).toBe(true);
    expect(service.isSpecialEmpty()).toBe(false);
    expect(service.specialCount()).toBe(SPECIAL_EVENTS.length);
  });

  it('returns a copy of all special events without exposing the source array', () => {
    const service = createService();
    const events = service.getAllSpecial();

    expect(events).toEqual(SPECIAL_EVENTS);
    expect(events).not.toBe(SPECIAL_EVENTS);
    expect(service.specialEvents()).not.toBe(SPECIAL_EVENTS);
  });

  it('finds a special event by id and returns undefined when it is absent', () => {
    const service = createService();

    expect(service.getSpecialById(SPECIAL_EVENTS[0].id)).toEqual(SPECIAL_EVENTS[0]);
    expect(service.getSpecialById('missing-event')).toBeUndefined();
  });

  it('treats empty regular and special sources as empty', () => {
    const service = createService([
      { provide: EVENTS_SOURCE, useValue: [] },
      { provide: SPECIAL_EVENTS_SOURCE, useValue: [] },
    ]);

    expect(service.hasEvents()).toBe(false);
    expect(service.isEmpty()).toBe(true);
    expect(service.count()).toBe(0);
    expect(service.getAll()).toEqual([]);
    expect(service.hasSpecialEvents()).toBe(false);
    expect(service.isSpecialEmpty()).toBe(true);
    expect(service.specialCount()).toBe(0);
    expect(service.getAllSpecial()).toEqual([]);
  });

  it('treats null and undefined sources as empty', () => {
    const service = createService([
      { provide: EVENTS_SOURCE, useValue: null },
      { provide: SPECIAL_EVENTS_SOURCE, useValue: undefined },
    ]);

    expect(service.hasEvents()).toBe(false);
    expect(service.isEmpty()).toBe(true);
    expect(service.count()).toBe(0);
    expect(service.getAll()).toEqual([]);
    expect(service.hasSpecialEvents()).toBe(false);
    expect(service.isSpecialEmpty()).toBe(true);
    expect(service.specialCount()).toBe(0);
    expect(service.getAllSpecial()).toEqual([]);
  });

  it('treats non-array sources as empty', () => {
    const service = createService([
      { provide: EVENTS_SOURCE, useValue: { events: EVENTS } },
      { provide: SPECIAL_EVENTS_SOURCE, useValue: { events: SPECIAL_EVENTS } },
    ]);

    expect(service.hasEvents()).toBe(false);
    expect(service.count()).toBe(0);
    expect(service.hasSpecialEvents()).toBe(false);
    expect(service.specialCount()).toBe(0);
  });
});
