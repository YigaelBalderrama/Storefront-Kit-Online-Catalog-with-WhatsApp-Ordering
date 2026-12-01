import { Component, effect, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Contacts } from '../../services/contacts';
import { CONTACT_COPY } from '../../contact.copy';
import {
  CONTACT_DAYS,
  CONTACT_PHONE_PATTERN,
  CONTACT_TEXT_LIMIT,
  CONTACT_URL_LIMIT,
  CONTACT_SUCCESS_DURATION_MS,
  SOCIAL_NETWORKS,
} from '../../contact.config';
import { ContactDetails } from '../../models/contact';
import { isContactUrl, isOpeningHours } from '../../mappers/contact-validation';

@Component({
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
  ],
  selector: 'app-contact-editor',
  styleUrl: './contact-editor.scss',
  templateUrl: './contact-editor.html',
})
export class ContactEditor {
  protected readonly contacts = inject(Contacts);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly copy = CONTACT_COPY;
  protected readonly networks = SOCIAL_NETWORKS;
  protected readonly textLimit = CONTACT_TEXT_LIMIT;
  protected readonly urlLimit = CONTACT_URL_LIMIT;
  protected readonly loaded = signal<ContactDetails | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  private readonly urlValidator = (control: AbstractControl) =>
    isContactUrl(control.value) ? null : { url: true };
  protected readonly form = this.fb.group({
    phone: ['', Validators.pattern(CONTACT_PHONE_PATTERN)],
    address: ['', Validators.maxLength(CONTACT_TEXT_LIMIT)],
    mapUrl: ['', this.urlValidator],
    social: this.fb.group({
      whatsapp: ['', this.urlValidator],
      facebook: ['', this.urlValidator],
      instagram: ['', this.urlValidator],
      tiktok: ['', this.urlValidator],
      youtube: ['', this.urlValidator],
    }),
    hours: this.fb.array(
      CONTACT_DAYS.map((day) =>
        this.fb.group(
          { day, closed: false, opens: '', closes: '' },
          {
            validators: (control) =>
              isOpeningHours(control.getRawValue()) ? null : { hours: true },
          },
        ),
      ),
    ),
  });

  constructor() {
    effect(() => {
      const details = this.contacts.details();
      if (!this.contacts.loading() && details && !this.loaded()) {
        this.form.reset({ ...details, hours: [...details.hours] });
        this.loaded.set(details);
      }
    });
  }

  protected reload(): void {
    this.contacts.retry();
    this.loaded.set(null);
    this.error.set('');
  }

  protected save(): void {
    if (this.saving() || !this.loaded()) return;
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    try {
      this.contacts.save(this.form.getRawValue(), this.loaded()!);
      this.snackBar.open(this.copy.saved, undefined, { duration: CONTACT_SUCCESS_DURATION_MS });
      void this.router.navigateByUrl('/contactos');
    } catch (error) {
      this.error.set(
        error instanceof Error && error.message === 'CONTACTS_CHANGED'
          ? this.copy.changed
          : this.copy.saveError,
      );
      this.saving.set(false);
    }
  }
}
