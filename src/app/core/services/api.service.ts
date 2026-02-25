import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Claim } from '../models/claim.model';

type ClaimQueryOpts = { mine?: boolean };

const GUEST_CIN_KEY = 'guest_cin';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = '/api/claims';
  private platformId = inject(PLATFORM_ID);

  constructor(private http: HttpClient) {}

  private getGuestCin(): string | null {
    if (!isPlatformBrowser(this.platformId)) return null;
    return localStorage.getItem(GUEST_CIN_KEY);
  }

  setGuestCin(cin: string): void {
    if (!isPlatformBrowser(this.platformId)) return;
    localStorage.setItem(GUEST_CIN_KEY, cin);
  }

  listClaims(q?: string, opts?: ClaimQueryOpts): Observable<Claim[]> {
    const query = (q ?? '').trim();
    const guestCin = this.getGuestCin();

    let params = new HttpParams();
    let has = false;

    if (query) {
      params = params.set('q', query);
      has = true;
    }
    if (opts?.mine) {
      params = params.set('mine', '1');
      has = true;
    }
    if (guestCin) {
      params = params.set('guestCin', guestCin);
      has = true;
    }

    return this.http.get<Claim[]>(this.baseUrl, { params: has ? params : undefined });
  }

  getClaim(id: string, opts?: ClaimQueryOpts): Observable<Claim> {
    const guestCin = this.getGuestCin();
    let params = new HttpParams();
    let has = false;

    if (opts?.mine) {
      params = params.set('mine', '1');
      has = true;
    }
    if (guestCin) {
      params = params.set('guestCin', guestCin);
      has = true;
    }

    return this.http.get<Claim>(`${this.baseUrl}/${encodeURIComponent(id)}`, {
      params: has ? params : undefined,
    });
  }

  createClaim(payload: unknown): Observable<Claim> {
    return this.http.post<Claim>(this.baseUrl, payload);
  }

  uploadClaimProofs(id: string, files: File[]): Observable<Claim> {
    const form = new FormData();
    for (const f of files) form.append('files', f, f.name);
    return this.http.post<Claim>(`${this.baseUrl}/${encodeURIComponent(id)}/proofs`, form);
  }

  getClaimProof(id: string, proofId: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${encodeURIComponent(id)}/proofs/${encodeURIComponent(proofId)}`, {
      responseType: 'blob',
    });
  }

  deleteClaim(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${encodeURIComponent(id)}`);
  }

  updateStatus(id: string, status: string): Observable<Claim> {
    return this.http.put<Claim>(`${this.baseUrl}/${encodeURIComponent(id)}/status`, { status });
  }
}
