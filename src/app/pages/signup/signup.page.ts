import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/services/i18n.service';
import { FlatpickrDirective } from '../../core/services/flatpickr.directive';

const TUNISIA_GOVERNORATES = [
  'Tunis', 'Ariana', 'Ben Arous', 'Manouba',
  'Nabeul', 'Zaghouan', 'Bizerte', 'Béja',
  'Jendouba', 'Le Kef', 'Siliana', 'Sousse',
  'Monastir', 'Mahdia', 'Sfax', 'Kairouan',
  'Kasserine', 'Sidi Bouzid', 'Gabès', 'Medenine',
  'Tataouine', 'Gafsa', 'Tozeur', 'Kebili',
] as const;

/**
 * ✅ Validator: allow any date selection, but show error if age < minAge.
 * Uses safe parsing for YYYY-MM-DD (no timezone surprises).
 */
function minAgeValidator(minAge: number) {
  return (control: AbstractControl): ValidationErrors | null => {
    const v = String(control.value || '').trim();
    if (!v) return null;

    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (!m) return { birthdayInvalid: true };

    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);

    const birth = new Date(y, mo, d);
    if (
      birth.getFullYear() !== y ||
      birth.getMonth() !== mo ||
      birth.getDate() !== d
    ) {
      return { birthdayInvalid: true };
    }

    const today = new Date();
    const now = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    let age = now.getFullYear() - birth.getFullYear();
    const mm = now.getMonth() - birth.getMonth();
    if (mm < 0 || (mm === 0 && now.getDate() < birth.getDate())) age--;

    return age >= minAge ? null : { minAge: true };
  };
}

function matchPasswords(group: AbstractControl): ValidationErrors | null {
  const p = group.get('password')?.value as string;
  const c = group.get('confirmPassword')?.value as string;
  if (!p || !c) return null;
  return p === c ? null : { passwordMismatch: true };
}

function cinValidator(control: AbstractControl): ValidationErrors | null {
  const v = String(control.value || '').trim();
  if (!v) return null;
  return /^\d{8}$/.test(v) ? null : { cinInvalid: true };
}

@Component({
  selector: 'app-signup-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, FlatpickrDirective],
  templateUrl: './signup.page.html',
  styleUrls: ['./signup.page.css'],
})
export class SignupPageComponent {
  /**
   * ✅ Important change:
   * Max date is TODAY so calendar stays clickable.
   * (Age restriction is handled by validator, not maxDate.)
   */
  readonly maxBirthDate: Date = (() => {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate()); // strip time
  })();

  private fb = inject(FormBuilder);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  auth = inject(AuthService);
  i18n = inject(I18nService);

  regions = TUNISIA_GOVERNORATES;

  loading = signal(false);
  error = signal<string | null>(null);

  form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
      cin: ['', [Validators.required, cinValidator]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
      phone: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(30)]],

      // ✅ Allow choosing any past date, but if < 16 -> minAge error
      birthday: ['', [Validators.required, minAgeValidator(16)]],

      region: ['', [Validators.required]],
      address: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],

      password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(200)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: matchPasswords }
  );

  ngOnInit(): void {
    // ✅ CIN digits-only + max 8
    this.form.controls.cin.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((raw) => {
        const cleaned = String(raw ?? '').replace(/\D+/g, '').slice(0, 8);
        if (cleaned !== raw) {
          this.form.controls.cin.setValue(cleaned, { emitEvent: false });
        }
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    const v = this.form.getRawValue();
    const email = v.email.trim().toLowerCase();

    this.auth
      .signup({
        fullName: v.fullName.trim(),
        cin: v.cin.trim(),
        email,
        phone: v.phone.trim(),
        birthday: v.birthday,

        region: v.region,
        address: v.address.trim(),

        password: v.password,
      })
      .subscribe({
        next: (res) => {
          this.loading.set(false);

          this.router.navigate(['/verify'], {
            queryParams: { email: res?.email || email, redirect: '/claims' },
          });
        },
        error: (err) => {
          this.loading.set(false);
          const msg =
            err?.error?.error ||
            err?.error?.message ||
            this.i18n.t('signup_failed') ||
            'Sign up failed.';
          this.error.set(msg);
        },
      });
  }
}