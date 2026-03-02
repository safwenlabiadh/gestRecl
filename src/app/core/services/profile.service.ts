import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export type UserSafe = {
  _id: string;
  fullName: string;
  cin: string;
  email: string;
  phone: string;
  birthday: string | Date;

  region: string | null;
  address: string;

  role: 'user' | 'admin' | 'superadmin';
  adminRegions: string[];

  isVerified: boolean;
  verifiedAt: string | Date | null;
};

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly baseUrl = '/api/auth';

  constructor(private http: HttpClient) {}

  me(): Observable<{ user: UserSafe }> {
    return this.http.get<{ user: UserSafe }>(`${this.baseUrl}/me`);
  }

  updateMe(payload: { phone?: string; region?: string; address?: string }): Observable<{ user: UserSafe }> {
    return this.http.put<{ user: UserSafe }>(`${this.baseUrl}/me`, payload);
  }

  changePassword(payload: { currentPassword: string; newPassword: string }): Observable<{ ok: true }> {
    return this.http.put<{ ok: true }>(`${this.baseUrl}/change-password`, payload);
  }
}