import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { SuperAdminService, AdminUserRow } from '../../core/services/superadmin.service';

@Component({
  selector: 'app-superadmin-users-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './superadmin-users.page.html',
  styleUrls: ['./superadmin-users.page.css'],
})
export class SuperAdminUsersPageComponent implements OnInit {
  private readonly api = inject(SuperAdminService);

  q = new FormControl<string>('', { nonNullable: true });

  users = signal<AdminUserRow[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.load('');
  }

  onSearch(ev: Event): void {
    ev.preventDefault();
    this.load(this.q.value);
  }

  reset(): void {
    this.q.setValue('');
    this.load('');
  }

  promote(u: AdminUserRow): void {
    if (u.role !== 'user') return;

    this.loading.set(true);
    this.error.set(null);

    this.api.promoteToAdmin(u._id).subscribe({
      next: (res) => {
        const updated = res.user;
        this.users.set(this.users().map(x => (x._id === updated._id ? updated : x)));
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error || 'Failed to promote user.');
      },
    });
  }

  demote(u: AdminUserRow): void {
    if (u.role !== 'admin') return;

    this.loading.set(true);
    this.error.set(null);

    this.api.demoteToUser(u._id).subscribe({
      next: (res) => {
        const updated = res.user;
        this.users.set(this.users().map(x => (x._id === updated._id ? updated : x)));
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error || 'Failed to remove admin role.');
      },
    });
  }

  private load(q: string): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.listUsers(q).subscribe({
      next: (items) => {
        this.users.set(items);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error || 'Failed to load users.');
      },
    });
  }
}
