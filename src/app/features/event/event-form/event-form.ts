import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { EventService } from '../services/event';
import { DEFAULT_EVENT_LOGO, EVENT_IMAGES } from '../data/event-images';
import {
  EVENT_WEEKDAYS,
  EventWeekday,
  EVENT_FORMATS,
  EventFormat,
  EVENT_TIME_PATTERN,
  EVENT_NAME_MAX_LENGTH,
  EVENT_DESCRIPTION_MIN_LENGTH,
} from '../event.config';
import { EVENT_COPY } from '../event.copy';
import { formatEventDays } from '../mappers/event-days';

@Component({
  selector: 'app-event-form',
  imports: [
    ReactiveFormsModule,
    NgOptimizedImage,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatRadioModule,
    MatSelectModule,
    MatSnackBarModule,
  ],
  templateUrl: './event-form.html',
  styleUrl: './event-form.scss',
})
export class EventForm {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly eventService = inject(EventService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly eventImages = EVENT_IMAGES;
  protected readonly weekdays = EVENT_WEEKDAYS;
  protected readonly formats = EVENT_FORMATS;
  protected readonly nameMaxLength = EVENT_NAME_MAX_LENGTH;
  protected readonly saving = signal(false);
  protected readonly saveError = signal('');
  protected readonly copy = EVENT_COPY;
  protected readonly allowsMotion = signal(false);
  protected readonly form = this.formBuilder.group({
    name: this.formBuilder.control('', [
      Validators.required,
      Validators.pattern(/\S/),
      Validators.maxLength(EVENT_NAME_MAX_LENGTH),
    ]),
    time: this.formBuilder.control('', [
      Validators.required,
      Validators.pattern(EVENT_TIME_PATTERN),
    ]),
    format: this.formBuilder.control<EventFormat | null>(null, Validators.required),
    days: this.formBuilder.control<EventWeekday[]>([]),
    description: this.formBuilder.control('', [
      Validators.required,
      Validators.minLength(EVENT_DESCRIPTION_MIN_LENGTH),
    ]),
    image: this.formBuilder.control('', Validators.required),
  });
  private readonly selectedDays = toSignal(this.form.controls.days.valueChanges, {
    initialValue: this.form.controls.days.value,
  });
  protected readonly selectedDaysLabel = computed(() => formatEventDays(this.selectedDays()) ?? '');

  constructor() {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: no-preference)');
    this.allowsMotion.set(motionPreference.matches);
    const updateMotionPreference = (event: MediaQueryListEvent) =>
      this.allowsMotion.set(event.matches);
    motionPreference.addEventListener('change', updateMotionPreference);
    this.destroyRef.onDestroy(() =>
      motionPreference.removeEventListener('change', updateMotionPreference),
    );
  }

  protected save(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.saveError.set('');
    const value = this.form.getRawValue();
    try {
      this.eventService.add({
        name: value.name,
        imageLogo: DEFAULT_EVENT_LOGO,
        days: value.days,
        time: value.time,
        format: value.format!,
        description: value.description,
        image: value.image,
      });
    } catch {
      this.saving.set(false);
      this.saveError.set(this.copy.saveError);
      return;
    }
    this.snackBar.open(this.copy.created, this.copy.close, { duration: 3000 });
    void this.router.navigateByUrl('/eventos');
  }

  protected cancel(): void {
    void this.router.navigateByUrl('/eventos');
  }

  protected isInvalid(controlName: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }
}
