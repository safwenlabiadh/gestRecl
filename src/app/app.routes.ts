import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import {
  adminGuard,
  superAdminGuard,
  guestOnlyGuard,
  homeRedirectMatchGuard,
} from './core/guards/role.guards';

export const routes: Routes = [
  {
    path: '',
    canMatch: [homeRedirectMatchGuard], // يسمح فقط للزوار غير المسجلين
    children: [
      { 
        path: '', 
        loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePageComponent)
      }
    ],
  },

  // إذا كان المستخدم مسجل دخول، يذهب إلى لوحة التحكم
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'claims' }
    ],
  },

  {
    path: 'login',
    canActivate: [guestOnlyGuard],
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPageComponent),
  },
  {
    path: 'gestionProfile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/gestionProfile/profile.page').then((m) => m.ProfilePage),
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
  {
    path: 'claims/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/new-claim/new-claim.page').then((m) => m.NewClaimPageComponent),
  },
  {
    path: 'claims/all',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/all-claims/all-claims.page').then((m) => m.AllClaimsPageComponent),
  },
  {
    path: 'claims',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/claims/claims.page').then((m) => m.ClaimsPageComponent),
  },
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./pages/admin/admin.page').then((m) => m.AdminPageComponent),
  },
  {
    path: 'superadmin/users',
    canActivate: [authGuard, superAdminGuard],
    loadComponent: () =>
      import('./pages/superadmin-users/superadmin-users.page').then(
        (m) => m.SuperAdminUsersPageComponent
      ),
  },
  { path: '**', redirectTo: '' },
];