import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { MatTooltip } from '@angular/material/tooltip';
import { AuthService } from '../../../core/auth/auth.service';
import { routes } from '../../../app.routes';
import { StoreHeader } from './store-header';

describe('StoreHeader event link', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StoreHeader],
      providers: [
        provideRouter(routes),
        { provide: AuthService, useValue: { validateSession: () => true } },
      ],
    }).compileComponents();
  });

  async function createHeader() {
    const fixture = TestBed.createComponent(StoreHeader);
    fixture.componentRef.setInput('count', 0);
    await fixture.whenStable();
    return fixture;
  }

  it('navigates directly to /eventos without opening an overlay', async () => {
    const fixture = await createHeader();
    const eventsLink = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>(
      'a[aria-label="Eventos"]',
    );

    expect(eventsLink?.getAttribute('href')).toBe('/eventos');
    expect(
      fixture.debugElement.query(By.css('a[aria-label="Eventos"]')).injector.get(MatTooltip)
        .message,
    ).toBe('Eventos');
    expect(eventsLink?.hasAttribute('aria-haspopup')).toBe(false);

    eventsLink?.click();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/eventos');
    expect(eventsLink?.classList.contains('store-header__action--active')).toBe(true);
  });
});
