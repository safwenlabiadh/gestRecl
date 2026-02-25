import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import {
  adminGuard,
  superAdminGuard,
  guestOnlyGuard,
  homeRedirectMatchGuard,
} from './core/guards/role.guards';

export const routes: Routes = [
  /**
   * ✅ NO landing page, but role-based home redirect:
   * Parent '' uses canMatch ONLY for "/"
   * Child '' redirects guests to /claims/new
   */
  {
    path: '',
    canMatch: [homeRedirectMatchGuard],
    children: [{ path: '', pathMatch: 'full', redirectTo: 'claims/new' }],
  },

  // public (but if logged-in redirect to home by role)
  {
    path: 'login',
    canActivate: [guestOnlyGuard],
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPageComponent),
  },
  {
    path: 'signup',
    canActivate: [guestOnlyGuard],
    loadComponent: () => import('./pages/signup/signup.page').then((m) => m.SignupPageComponent),
  },
  {
    path: 'verify',
    loadComponent: () => import('./pages/verify/verify.page').then((m) => m.VerifyPageComponent),
  },

  // public
  {
    path: 'claims/new',
    loadComponent: () =>
      import('./pages/new-claim/new-claim.page').then((m) => m.NewClaimPageComponent),
  },

  // ✅ protected: MY tickets (admins should NOT be redirected away)
  {
    path: 'claims',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/claims/claims.page').then((m) => m.ClaimsPageComponent),
  },

  // admin area (admin OR superadmin depending on your adminGuard logic)
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./pages/admin/admin.page').then((m) => m.AdminPageComponent),
  },

  // superadmin area (superadmin only)
  {
    path: 'superadmin/users',
    canActivate: [authGuard, superAdminGuard],
    loadComponent: () =>
      import('./pages/superadmin-users/superadmin-users.page').then(
        (m) => m.SuperAdminUsersPageComponent
      ),
  },

  // fallback -> go to homepage (which then redirects by role/guest)
  { path: '**', redirectTo: '' },
];