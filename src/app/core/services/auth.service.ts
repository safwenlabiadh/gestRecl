import { Injectable, signal, computed, inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';

export type AuthUser = {
  id?: string;
  _id?: string;
  fullName?: string;
  cin?: string;
  email?: string;
  phone?: string;
  birthday?: string;
  address?: string;
  role?: string;
  isVerified?: boolean;
  verifiedAt?: string | null;
};

export type SignupPayload = {
  fullName: string;
  cin: string;
  email: string;
  phone: string;
  password: string;
  birthday: string; // YYYY-MM-DD
  address: string;
};

type AuthResponse = {
  token?: string;
  accessToken?: string;
  user?: AuthUser;
};

type RegisterResponse = {
  verificationRequired?: boolean;
  email?: string;
  mailSent?: boolean;
  message?: string;
  error?: string;
};

type ResendResponse = { ok?: boolean; message?: string };

const LS_TOKEN = 'auth_token';
const LS_USER = 'auth_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private platformId = inject(PLATFORM_ID);

  private _token = signal<string | null>(null);
  private _user = signal<AuthUser | null>(null);

  token = computed(() => this._token());
  user = computed(() => this._user());
  isLoggedIn = computed(() => !!this._token());

  initFromStorage(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    
    const t = localStorage.getItem(LS_TOKEN);
    const u = localStorage.getItem(LS_USER);

    this._token.set(t || null);
    if (u) {
      try {
        this._user.set(JSON.parse(u) as AuthUser);
      } catch {
        this._user.set(null);
      }
    } else {
      this._user.set(null);
    }
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/login', { email, password })
      .pipe(tap((res) => this.applyAuthResponse(res)));
  }

  signup(payload: SignupPayload): Observable<RegisterResponse> {
    // ✅ register no longer returns token; it returns verificationRequired
    return this.http.post<RegisterResponse>('/api/auth/register', payload);
  }

  verifyEmail(email: string, code: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/verify', { email, code })
      .pipe(tap((res) => this.applyAuthResponse(res)));
  }

  resendCode(email: string): Observable<ResendResponse> {
    return this.http.post<ResendResponse>('/api/auth/resend-code', { email });
  }

  logout(): void {
    this._token.set(null);
    this._user.set(null);
    localStorage.removeItem(LS_TOKEN);
    localStorage.removeItem(LS_USER);
  }

  private applyAuthResponse(res: AuthResponse): void {
    const token = res.token ?? res.accessToken ?? null;
    if (!token) return;

    this._token.set(token);
    localStorage.setItem(LS_TOKEN, token);

    if (res.user) {
      this._user.set(res.user);
      localStorage.setItem(LS_USER, JSON.stringify(res.user));
    }
  }
}
