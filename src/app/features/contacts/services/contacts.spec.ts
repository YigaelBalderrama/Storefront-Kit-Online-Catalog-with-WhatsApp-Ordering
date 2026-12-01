import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../../core/auth/auth.service';
import { CONTACT_STORAGE_KEY } from '../contact.config';
import { CONTACT_DETAILS } from '../data/contacts';
import { Contacts } from './contacts';

describe('Contacts persistence and permissions', () => {
  const admin = signal(true);
  const session = signal(true);
  beforeEach(() => {
    localStorage.clear();
    admin.set(true);
    session.set(true);
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { isAdmin: admin, validateSession: session } }],
    });
  });
  afterEach(() => vi.restoreAllMocks());
  async function setup() {
    const contacts = TestBed.inject(Contacts);
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
    TestBed.tick();
    return contacts;
  }
  it('restores administrator changes after a fresh service loads', async () => {
    const contacts = await setup();
    const changed = { ...CONTACT_DETAILS, address: 'Nueva dirección' };
    contacts.save(changed, contacts.details()!);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { isAdmin: admin, validateSession: session } }],
    });
    const restored = await setup();
    expect(restored.details()?.address).toBe(changed.address);
  });
  it.each(['role', 'session'])('rejects writes without a valid %s', async (kind) => {
    const contacts = await setup();
    if (kind === 'role') admin.set(false);
    else session.set(false);
    expect(() => contacts.save(CONTACT_DETAILS, contacts.details()!)).toThrow('ADMIN_REQUIRED');
    expect(localStorage.getItem(CONTACT_STORAGE_KEY)).toBeNull();
  });
  it('rejects unsafe URLs and reversed opening hours', async () => {
    const contacts = await setup();
    expect(() =>
      contacts.save({ ...CONTACT_DETAILS, phone: '-------' }, contacts.details()!),
    ).toThrow('INVALID_CONTACTS');
    expect(() =>
      contacts.save({ ...CONTACT_DETAILS, mapUrl: 'javascript:alert(1)' }, contacts.details()!),
    ).toThrow('INVALID_CONTACTS');
    const hours = CONTACT_DETAILS.hours.map((hour) => ({
      ...hour,
      closed: false,
      opens: '22:00',
      closes: '14:00',
    }));
    expect(() => contacts.save({ ...CONTACT_DETAILS, hours }, contacts.details()!)).toThrow(
      'INVALID_CONTACTS',
    );
  });
  it('falls back with a warning when stored data is corrupt', async () => {
    localStorage.setItem(CONTACT_STORAGE_KEY, '{"hours":[]}');
    const contacts = await setup();
    expect(contacts.details()).toEqual(CONTACT_DETAILS);
    expect(contacts.restoreWarning()).toBe(true);
  });
  it('preserves published data if writing storage fails', async () => {
    const contacts = await setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QUOTA');
    });
    expect(() =>
      contacts.save({ ...CONTACT_DETAILS, address: 'Cambio' }, contacts.details()!),
    ).toThrow('QUOTA');
    expect(contacts.details()).toEqual(CONTACT_DETAILS);
  });
  it('prevents a stale editor from overwriting another tab', async () => {
    const contacts = await setup();
    const previous = contacts.details()!;
    localStorage.setItem(
      CONTACT_STORAGE_KEY,
      JSON.stringify({ ...CONTACT_DETAILS, address: 'Otra pestaña' }),
    );
    expect(() => contacts.save(CONTACT_DETAILS, previous)).toThrow('CONTACTS_CHANGED');
    window.dispatchEvent(new StorageEvent('storage', { key: CONTACT_STORAGE_KEY }));
    TestBed.tick();
    await TestBed.inject(ApplicationRef).whenStable();
    TestBed.tick();
    expect(contacts.details()?.address).toBe('Otra pestaña');
    expect(() => contacts.save(CONTACT_DETAILS, previous)).toThrow('CONTACTS_CHANGED');
  });
});
