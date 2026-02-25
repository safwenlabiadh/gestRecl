import { CanActivateFn, CanMatchFn, Router, UrlSegment } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

function homeByRole(role?: string | null): string {
  if (role === 'superadmin') return '/superadmin/users';
  if (role === 'admin') return '/admin';
  return '/claims';
}

/**
 * ✅ CanMatch for ONLY the homepage "/"
 * - If URL is not empty (segments.length > 0): do NOT match this route (return false)
 * - If URL is "/":
 *   - guest: allow matching so the child redirect sends them to /claims/new
 *   - logged in: redirect by role
 */
export const homeRedirectMatchGuard: CanMatchFn = (_route, segments: UrlSegment[]) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Only handle the real homepage "/"
  if (segments.length > 0) return false;

  // Guest -> allow child redirectTo to run
  if (!auth.isLoggedIn()) return true;

  // Logged in -> redirect by role
  const role = auth.user()?.role ?? null;
  return router.createUrlTree([homeByRole(role)]);
};

/**
 * ✅ Block login/signup if already logged in
 */
export const guestOnlyGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) return true;

  const role = auth.user()?.role ?? null;
  return router.createUrlTree([homeByRole(role)]);
};

/**
 * ✅ Admin page access: admin OR superadmin
 */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const role = auth.user()?.role ?? null;
  if (role === 'admin' || role === 'superadmin') return true;

  return router.createUrlTree(['/claims']);
};

/**
 * ✅ Superadmin page access: superadmin only
 */
export const superAdminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const role = auth.user()?.role ?? null;
  if (role === 'superadmin') return true;

  return router.createUrlTree(['/claims']);
};

/**
 * ✅ If admin/superadmin tries to open /claims, push them to their default page
 */
export const redirectClaimsByRoleGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const role = auth.user()?.role ?? null;

  if (role === 'superadmin') return router.createUrlTree(['/superadmin/users']);
  if (role === 'admin') return router.createUrlTree(['/admin']);

  return true;
};
