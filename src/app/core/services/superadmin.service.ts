import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export type AdminScope = 'global' | 'regional';

export type AdminUserRow = {
  _id: string;
  fullName: string;
  cin: string;
  email: string;
  phone?: string;

  role: 'user' | 'admin' | 'superadmin';

  isVerified: boolean;
  verifiedAt: string | null;
  createdAt?: string | null;

  region?: string | null;
  address?: string | null;

  // ✅ backend now returns this
  adminScope?: AdminScope | null;

  adminRegions?: string[] | null;
};

export type SetAdminPayload =
  | { scope: 'global'; adminRegions?: string[] } // allow omitted or []
  | { scope: 'regional'; adminRegions: string[] }; // must contain exactly 1

@Injectable({ providedIn: 'root' })
export class SuperAdminService {
  private readonly baseUrl = '/api/superadmin';

  constructor(private http: HttpClient) {}

  listUsers(q?: string): Observable<AdminUserRow[]> {
    const query = (q ?? '').trim();
    const params = query ? new HttpParams().set('q', query) : undefined;
    return this.http.get<AdminUserRow[]>(`${this.baseUrl}/users`, { params });
  }

  promoteToAdmin(id: string, payload: SetAdminPayload): Observable<{ user: AdminUserRow }> {
    return this.http.patch<{ user: AdminUserRow }>(
      `${this.baseUrl}/users/${encodeURIComponent(id)}/promote`,
      payload
    );
  }

  demoteToUser(id: string): Observable<{ user: AdminUserRow }> {
    return this.http.patch<{ user: AdminUserRow }>(
      `${this.baseUrl}/users/${encodeURIComponent(id)}/demote`,
      {}
    );
  }

  regionsStatus() {
    return this.http.get<Array<{ region: string; available: boolean; takenBy: any | null }>>(
      `${this.baseUrl}/regions/status`
    );
  }
}