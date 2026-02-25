import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/services/i18n.service';

@Component({
  selector: 'app-verify-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './verify.page.html',
  styleUrls: ['./verify.page.css'],
})
export class VerifyPageComponent {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  auth = inject(AuthService);
  i18n = inject(I18nService);

  loading = signal(false);
  error = signal<string | null>(null);
  info = signal<string | null>(null);

  redirect = signal('/claims');

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((qp) => {
      const email = String(qp['email'] || '').trim().toLowerCase();
      const redirect = String(qp['redirect'] || '/claims');
      if (email) this.form.controls.email.setValue(email);
      this.redirect.set(redirect);
    });

    // digits only, max 6
    this.form.controls.code.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((raw) => {
        const cleaned = String(raw ?? '').replace(/\D+/g, '').slice(0, 6);
        if (cleaned !== raw) this.form.controls.code.setValue(cleaned, { emitEvent: false });
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.info.set(null);

    const { email, code } = this.form.getRawValue();

    this.auth.verifyEmail(email.trim().toLowerCase(), code.trim()).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigateByUrl(this.redirect());
      },
      error: (err) => {
        this.loading.set(false);
        const msg =
          err?.error?.error ||
          err?.error?.message ||
          this.i18n.t('verify_failed') ||
          'Verification failed.';
        this.error.set(msg);
      },
    });
  }

  resend(): void {
    const email = this.form.controls.email.value.trim().toLowerCase();
    if (!email || this.form.controls.email.invalid) {
      this.form.controls.email.markAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.info.set(null);

    this.auth.resendCode(email).subscribe({
      next: () => {
        this.loading.set(false);
        this.info.set(this.i18n.t('code_sent'));
      },
      error: (err) => {
        this.loading.set(false);
        const msg =
          err?.error?.error ||
          err?.error?.message ||
          this.i18n.t('resend_failed') ||
          'Failed to resend code.';
        this.error.set(msg);
      },
    });
  }
}
