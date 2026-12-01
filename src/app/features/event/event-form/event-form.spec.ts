import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatSelectHarness } from '@angular/material/select/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { EventForm } from './event-form';
import { EventService } from '../services/event';

describe('EventForm weekdays', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));
    TestBed.configureTestingModule({
      imports: [EventForm],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { validateSession: () => true, isAdmin: () => true } },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function setup() {
    const fixture = TestBed.createComponent(EventForm);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const select = await TestbedHarnessEnvironment.loader(fixture).getHarness(
      MatSelectHarness.with({ selector: '[formControlName="days"]' }),
    );
    for (const [control, value] of [
      ['name', 'Evento con varios días'],
      ['time', '18:30'],
      ['description', 'Descripción del evento'],
    ]) {
      const input = element.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        `[formControlName="${control}"]`,
      )!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    element.querySelector<HTMLInputElement>('input[type="radio"]')!.click();
    await fixture.whenStable();
    const format = await TestbedHarnessEnvironment.loader(fixture).getHarness(
      MatSelectHarness.with({ selector: '[formControlName="format"]' }),
    );
    await format.open();
    await format.clickOptions({ text: 'Standard' });
    const submit = async () => {
      element.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      await fixture.whenStable();
    };
    return { select, submit, element, fixture };
  }

  it('selects multiple weekdays, saves them in calendar order, and navigates to the event list', async () => {
    const { select, submit, element } = await setup();
    expect(await select.isMultiple()).toBe(true);
    await select.open();
    expect(await select.getOptions()).toHaveLength(7);
    await select.clickOptions({ text: 'Domingo' });
    await select.clickOptions({ text: 'Miércoles' });
    await select.clickOptions({ text: 'Lunes' });
    await select.close();
    expect(element.querySelector('.event-form__selected-days')?.textContent).toContain(
      'Lunes, Miércoles, Domingo',
    );
    await submit();
    const count = TestBed.inject(EventService).count();
    await submit();
    expect(TestBed.inject(EventService).count()).toBe(count);
    expect(TestBed.inject(EventService).events()[0]).toMatchObject({
      name: 'Evento con varios días',
      days: ['monday', 'wednesday', 'sunday'],
      time: '18:30',
      format: 'standard',
    });
    expect(TestBed.inject(Router).navigateByUrl).toHaveBeenCalledWith('/eventos');
  }, 10000);

  it('allows clearing all selections and saves an event without confirmed days', async () => {
    const { select, submit } = await setup();
    await select.open();
    await select.clickOptions({ text: 'Sábado' });
    await select.clickOptions({ text: 'Sábado' });
    await select.close();
    expect(await select.isEmpty()).toBe(true);
    await submit();
    expect(TestBed.inject(EventService).events()[0].days).toEqual([]);
  });

  it('requires an hour before saving and preserves the other fields', async () => {
    const { element, submit } = await setup();
    const count = TestBed.inject(EventService).count();
    const time = element.querySelector<HTMLInputElement>('input[formControlName="time"]')!;
    time.value = '';
    time.dispatchEvent(new Event('input'));
    await submit();
    expect(TestBed.inject(EventService).count()).toBe(count);
    expect(element.textContent).toContain('Elige una hora válida');
    expect(element.querySelector<HTMLInputElement>('input[formControlName="name"]')?.value).toBe(
      'Evento con varios días',
    );
  });

  it('preserves the form and allows retry when the administrator session is no longer valid', async () => {
    const { element, submit } = await setup();
    const count = TestBed.inject(EventService).count();
    vi.spyOn(TestBed.inject(AuthService), 'validateSession').mockReturnValue(false);
    await submit();
    expect(TestBed.inject(EventService).count()).toBe(count);
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'sesión de administrador',
    );
    expect(element.querySelector<HTMLInputElement>('input[formControlName="time"]')?.value).toBe(
      '18:30',
    );
    expect(element.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(false);
  });
});
