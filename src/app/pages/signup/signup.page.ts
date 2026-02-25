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
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  auth = inject(AuthService);
  i18n = inject(I18nService);

  loading = signal(false);
  error = signal<string | null>(null);

  form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
      cin: ['', [Validators.required, cinValidator]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
      phone: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(30)]],
      birthday: ['', [Validators.required]], // "YYYY-MM-DD" via flatpickr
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
        address: v.address.trim(),
        password: v.password,
      })
      .subscribe({
        next: (res) => {
          this.loading.set(false);

          // ✅ go verify page after signup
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
