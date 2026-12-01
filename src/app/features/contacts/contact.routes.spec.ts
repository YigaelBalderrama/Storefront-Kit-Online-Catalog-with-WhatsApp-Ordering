import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../../app.config';
import { routes } from '../../app.routes';
import { AuthService } from '../../core/auth/auth.service';
import { CONTACT_DETAILS } from './data/contacts';
import { CONTACT_STORAGE_KEY } from './contact.config';

describe('Contact routes and editor', () => {
  const admin = signal(false);
  const session = signal(false);
  beforeEach(() => {
    localStorage.clear();
    admin.set(false);
    session.set(false);
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideRouter(routes),
        { provide: AuthService, useValue: { isAdmin: admin, validateSession: session } },
      ],
    });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  it('shows public contact links and opening hours without editing controls', async () => {
    const harness = await RouterTestingHarness.create('/contactos');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.textContent).toContain('14:30');
    expect(harness.routeNativeElement?.querySelectorAll('.contacts__social')).toHaveLength(5);
    expect(harness.routeNativeElement?.querySelector('a[href="/contactos/editar"]')).toBeNull();
  });
  it('handles empty social links and location', async () => {
    localStorage.setItem(
      CONTACT_STORAGE_KEY,
      JSON.stringify({
        ...CONTACT_DETAILS,
        address: '',
        mapUrl: '',
        phone: '',
        social: { whatsapp: '', facebook: '', instagram: '', tiktok: '', youtube: '' },
      }),
    );
    const harness = await RouterTestingHarness.create('/contactos');
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement?.textContent).toContain('No hay redes sociales publicadas.');
    expect(harness.routeNativeElement?.textContent).toContain('Ubicación por confirmar.');
  });
  it('redirects guests from the editor to login', async () => {
    await RouterTestingHarness.create('/contactos/editar');
    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fcontactos%2Feditar');
  });
  it('rejects signed-in non-administrators', async () => {
    session.set(true);
    await RouterTestingHarness.create('/contactos/editar');
    expect(TestBed.inject(Router).url).toBe('/catalogo');
  });
  it('retains entered changes and shows the failure when storage is unavailable', async () => {
    session.set(true);
    admin.set(true);
    const harness = await RouterTestingHarness.create('/contactos/editar');
    await harness.fixture.whenStable();
    const root = harness.routeNativeElement!;
    const address = root.querySelector<HTMLTextAreaElement>('textarea')!;
    address.value = 'Dirección que no debe perderse';
    address.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QUOTA');
    });
    root
      .querySelector<HTMLFormElement>('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      'No se guardaron los cambios',
    );
    expect(address.value).toBe('Dirección que no debe perderse');
    expect(root.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(false);
  });
});
