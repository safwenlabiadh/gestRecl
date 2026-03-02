import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/services/i18n.service';

function normRole(role?: string | null): string {
  return String(role ?? '').toLowerCase().trim();
}

function homeByRole(role?: string | null): string {
  const r = normRole(role);
  if (r === 'superadmin') return '/superadmin/users';
  if (r === 'admin') return '/admin';
  return '/claims';
}

// Only allow internal app paths like "/claims", "/admin", etc.
function safeRedirect(input: any): string | null {
  const s = String(input ?? '').trim();
  if (!s) return null;
  if (!s.startsWith('/')) return null;
  if (s.startsWith('//')) return null; // avoid protocol-relative
  return s;
}

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.css'],
})
export class LoginPageComponent {
  private fb = inject(FormBuilder);
  private router = inject(Router);

  auth = inject(AuthService);
  i18n = inject(I18nService);

  loading = signal(false);
  error = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(200)]],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    const { email, password } = this.form.getRawValue();
    const emailNorm = email.trim().toLowerCase();

    this.auth.login(emailNorm, password).subscribe({
      next: () => {
        this.loading.set(false);

        // ✅ prefer ?redirect= if present, otherwise role home
        const qp = this.router.routerState.snapshot.root.queryParams;
        const requested = safeRedirect(qp['redirect']);

        const role = this.auth.user()?.role ?? null;
        const fallback = homeByRole(role);

        // superadmin should not accidentally land in /claims by default
        const finalUrl = requested || fallback;

        this.router.navigateByUrl(finalUrl);
      },
      error: (err) => {
        this.loading.set(false);

        // ✅ not verified => go verify page
        if (err?.status === 403 && err?.error?.code === 'EMAIL_NOT_VERIFIED') {
          const qp = this.router.routerState.snapshot.root.queryParams;

          // keep requested redirect if any, else after verify go to /claims
          // (we don't know role yet because login didn't succeed)
          const requested = safeRedirect(qp['redirect']) || '/claims';

          const emailFromApi = String(err?.error?.email || emailNorm);
          this.router.navigate(['/verify'], { queryParams: { email: emailFromApi, redirect: requested } });
          return;
        }

        const msg =
          err?.error?.error ||
          err?.error?.message ||
          this.i18n.t('login_failed') ||
          'Login failed. Check email/password.';

        this.error.set(msg);
      },
    });
  }
}