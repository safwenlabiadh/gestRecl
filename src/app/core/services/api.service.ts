import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Claim } from '../models/claim.model';

type ClaimQueryOpts = { mine?: boolean };

type PublicListOpts = {
  region?: string;
  sortBy?: 'createdAt' | 'region';
  order?: 'asc' | 'desc';
};

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = '/api/claims';

  constructor(private http: HttpClient) {}

  // MY / role-scoped list
  listClaims(q?: string, opts?: ClaimQueryOpts): Observable<Claim[]> {
    const query = (q ?? '').trim();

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

    return this.http.get<Claim[]>(this.baseUrl, { params: has ? params : undefined });
  }

  // MY / role-scoped detail
  getClaim(id: string, opts?: ClaimQueryOpts): Observable<Claim> {
    let params = new HttpParams();
    let has = false;

    if (opts?.mine) {
      params = params.set('mine', '1');
      has = true;
    }

    return this.http.get<Claim>(`${this.baseUrl}/${encodeURIComponent(id)}`, {
      params: has ? params : undefined,
    });
  }

  // ✅ PUBLIC SAFE: all tickets list (no sensitive fields returned by backend)
  listPublicClaims(q?: string, opts?: PublicListOpts): Observable<Claim[]> {
    const query = (q ?? '').trim();

    let params = new HttpParams();
    let has = false;

    if (query) {
      params = params.set('q', query);
      has = true;
    }
    if (opts?.region) {
      params = params.set('region', opts.region);
      has = true;
    }
    if (opts?.sortBy) {
      params = params.set('sortBy', opts.sortBy);
      has = true;
    }
    if (opts?.order) {
      params = params.set('order', opts.order);
      has = true;
    }

    return this.http.get<Claim[]>(`${this.baseUrl}/all`, { params: has ? params : undefined });
  }

  // ✅ PUBLIC SAFE detail
  getPublicClaim(id: string): Observable<Claim> {
    return this.http.get<Claim>(`${this.baseUrl}/all/${encodeURIComponent(id)}`);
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
    return this.http.get(
      `${this.baseUrl}/${encodeURIComponent(id)}/proofs/${encodeURIComponent(proofId)}`,
      { responseType: 'blob' }
    );
  }

  deleteClaim(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${encodeURIComponent(id)}`);
  }

  updateStatus(id: string, status: string): Observable<Claim> {
    return this.http.put<Claim>(`${this.baseUrl}/${encodeURIComponent(id)}/status`, { status });
  }
}