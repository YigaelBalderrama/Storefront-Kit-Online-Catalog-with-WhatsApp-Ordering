import { DestroyRef, Injectable, computed, inject, resource, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { CONTACT_STORAGE_KEY } from '../contact.config';
import { parseContactDetails } from '../mappers/contact-validation';
import { ContactDetails } from '../models/contact';

@Injectable({ providedIn: 'root' })
export class Contacts {
  private readonly auth = inject(AuthService);
  private readonly warning = signal(false);
  private snapshot: string | null = null;
  private readonly state = resource({
    loader: async ({ abortSignal }): Promise<ContactDetails> => {
      const { CONTACT_DETAILS } = await import('../data/contacts');
      abortSignal.throwIfAborted();
      this.warning.set(false);
      try {
        this.snapshot = localStorage.getItem(CONTACT_STORAGE_KEY);
        if (this.snapshot !== null) return parseContactDetails(JSON.parse(this.snapshot));
      } catch {
        this.warning.set(true);
      }
      return parseContactDetails(CONTACT_DETAILS);
    },
  });
  readonly details = computed(() => (this.state.hasValue() ? this.state.value() : undefined));
  readonly loading = this.state.isLoading;
  readonly error = this.state.error;
  readonly restoreWarning = this.warning.asReadonly();

  constructor() {
    const onStorage = (event: StorageEvent) => {
      if (event.key === CONTACT_STORAGE_KEY || event.key === null) this.retry();
    };
    window.addEventListener('storage', onStorage);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', onStorage));
  }

  retry(): void {
    this.state.reload();
  }

  save(value: ContactDetails, expected: ContactDetails): void {
    if (!this.auth.validateSession() || !this.auth.isAdmin()) throw new Error('ADMIN_REQUIRED');
    if (this.loading() || this.error() || !this.details()) throw new Error('CONTACTS_NOT_READY');
    const data = parseContactDetails(value);
    if (expected !== this.details() || localStorage.getItem(CONTACT_STORAGE_KEY) !== this.snapshot)
      throw new Error('CONTACTS_CHANGED');
    const serialized = JSON.stringify(data);
    localStorage.setItem(CONTACT_STORAGE_KEY, serialized);
    this.snapshot = serialized;
    this.state.set(data);
    this.warning.set(false);
  }
}
