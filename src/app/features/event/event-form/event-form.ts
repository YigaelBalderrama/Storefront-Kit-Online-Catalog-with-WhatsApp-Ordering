import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { EventService } from '../services/event';
import { DEFAULT_EVENT_LOGO, EVENT_IMAGES } from '../data/event-images';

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
    MatSnackBarModule,
  ],
  templateUrl: './event-form.html',
  styleUrl: './event-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventForm {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly eventService = inject(EventService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly eventImages = EVENT_IMAGES;
  protected readonly allowsMotion = signal(false);
  protected readonly form = this.formBuilder.group({
    id: this.formBuilder.control('', [Validators.required, Validators.maxLength(80)]),
    days: this.formBuilder.control(''),
    description: this.formBuilder.control('', [Validators.required, Validators.minLength(3)]),
    image: this.formBuilder.control('', Validators.required),
  });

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
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.eventService.add({
      id: value.id.trim(),
      imageLogo: DEFAULT_EVENT_LOGO,
      ...(value.days.trim() ? { days: value.days.trim() } : {}),
      description: value.description.trim(),
      image: value.image.trim(),
    });
    this.snackBar.open('Evento creado', 'Cerrar', { duration: 3000 });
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
