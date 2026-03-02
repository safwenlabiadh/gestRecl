import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import {
  SuperAdminService,
  AdminUserRow,
  AdminScope,
  SetAdminPayload,
} from '../../core/services/superadmin.service';

const TUNISIA_GOVERNORATES = [
  'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba',
  'Kairouan', 'Kasserine', 'Kébili', 'Kef', 'Mahdia', 'Manouba', 'Medenine',
  'Monastir', 'Nabeul', 'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse',
  'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
] as const;

type RegionsMap = Record<string, string[]>;
type RowErrorMap = Record<string, string | null>;

type TakenBy = { _id: string; fullName: string; cin: string } | null;
type RegionStatusRow = { region: string; available: boolean; takenBy: TakenBy };
type RegionStatusMap = Record<string, RegionStatusRow>;

type RegionGroup = { region: string; admins: AdminUserRow[] };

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
  rowError = signal<RowErrorMap>({});

  pickerOpenFor = signal<string | null>(null);
  draftRegions = signal<RegionsMap>({});

  readonly allRegions = TUNISIA_GOVERNORATES;
  regionStatus = signal<RegionStatusMap>({});

  // ---------------- derived groups ----------------

  superAdmins = computed(() => this.users().filter((u) => u.role === 'superadmin'));

  globalAdmin = computed(() => {
    return (
      this.users().find((u) => u.role === 'admin' && (Array.isArray(u.adminRegions) ? u.adminRegions.length : 0) === 0) ||
      null
    );
  });

  regionalAdmins = computed(() => {
    return this.users().filter((u) => u.role === 'admin' && (Array.isArray(u.adminRegions) ? u.adminRegions.length : 0) === 1);
  });

  regionalGroups = computed<RegionGroup[]>(() => {
    const map = new Map<string, AdminUserRow[]>();
    for (const a of this.regionalAdmins()) {
      const region = (Array.isArray(a.adminRegions) && a.adminRegions[0]) ? String(a.adminRegions[0]) : '—';
      const arr = map.get(region) || [];
      arr.push(a);
      map.set(region, arr);
    }

    const groups = Array.from(map.entries()).map(([region, admins]) => ({
      region,
      admins: admins.sort((x, y) => String(x.fullName).localeCompare(String(y.fullName))),
    }));

    return groups.sort((a, b) => a.region.localeCompare(b.region));
  });

  verifiedUsers = computed(() =>
    this.users()
      .filter((u) => u.role === 'user' && u.isVerified === true)
      .sort((a, b) => String(a.fullName).localeCompare(String(b.fullName)))
  );

  unverifiedUsers = computed(() =>
    this.users()
      .filter((u) => u.role === 'user' && u.isVerified !== true)
      .sort((a, b) => String(a.fullName).localeCompare(String(b.fullName)))
  );

  stats = computed(() => {
    const list = this.users();
    const total = list.length;
    const admins = list.filter((u) => u.role === 'admin').length;
    const verified = list.filter((u) => u.isVerified === true).length;

    const global = this.globalAdmin() ? 1 : 0;
    const regional = this.regionalAdmins().length;

    const rs = this.regionStatus();
    const regionsTaken = Object.keys(rs).length ? Object.values(rs).filter((x) => !x.available).length : 0;

    return { total, admins, verified, regionsTaken, global, regional };
  });

  ngOnInit(): void {
    this.load('');
    this.loadRegionStatus();
  }

  onSearch(ev: Event): void {
    ev.preventDefault();
    this.load(this.q.value);
  }

  reset(): void {
    this.q.setValue('');
    this.load('');
  }

  // ---------------- UI helpers ----------------

  hasPickerOpen = (userId: string) => this.pickerOpenFor() === userId;

  canPromote(u: AdminUserRow): boolean {
    return u.role !== 'superadmin' && u.isVerified === true;
  }

  isGlobalAdmin(u: AdminUserRow): boolean {
    return u.role === 'admin' && (Array.isArray(u.adminRegions) ? u.adminRegions.length : 0) === 0;
  }

  isRegionalAdmin(u: AdminUserRow): boolean {
    return u.role === 'admin' && (Array.isArray(u.adminRegions) ? u.adminRegions.length : 0) === 1;
  }

  globalAdminExistsForOthers(u: AdminUserRow): boolean {
    const g = this.globalAdmin();
    return !!g && g._id !== u._id;
  }

  globalAdminLabel(): string {
    const g = this.globalAdmin();
    if (!g) return 'None';
    return `${g.fullName} (${g.cin})`;
  }

  togglePicker(u: AdminUserRow): void {
    // no picker for superadmin, unverified, or global admin (by request)
    if (u.role === 'superadmin') return;
    if (u.isVerified !== true) return;
    if (this.isGlobalAdmin(u)) return;

    this.ensureDraftRegions(u);

    const isOpen = this.pickerOpenFor() === u._id;
    this.pickerOpenFor.set(isOpen ? null : u._id);
    this.setRowError(u._id, null);
  }

  isRegionChecked(u: AdminUserRow, region: string): boolean {
    return this.getDraftRegions(u).includes(region);
  }

  setSingleRegion(u: AdminUserRow, region: string): void {
    if (this.isRegionTakenByOther(u, region)) return;

    const current = this.getDraftRegions(u);
    const next = current.includes(region) ? [] : [region];
    this.setDraftRegions(u._id, next);
    this.setRowError(u._id, null);
  }

  clearRegions(u: AdminUserRow): void {
    this.setDraftRegions(u._id, []);
    this.setRowError(u._id, null);
  }

  displayHomeRegion(u: AdminUserRow): string {
    return this.getHomeRegion(u) ?? '—';
  }

  adminScopeLabel(u: AdminUserRow): string {
    const scope = (u.adminScope ?? null) as AdminScope | null;
    if (scope) return scope;

    const arr = Array.isArray(u.adminRegions) ? u.adminRegions : [];
    return arr.length ? 'regional' : 'global';
  }

  // ---------------- availability helpers ----------------

  isRegionAvailable(region: string): boolean {
    const row = this.regionStatus()[region];
    if (!row) return true;
    return row.available === true;
  }

  takenByLabel(region: string): string | null {
    const row = this.regionStatus()[region];
    if (!row || row.available || !row.takenBy) return null;
    return `Taken by: ${row.takenBy.fullName} (${row.takenBy.cin})`;
  }

  isRegionTakenByOther(u: AdminUserRow, region: string): boolean {
    const row = this.regionStatus()[region];
    if (!row || row.available) return false;
    const who = row.takenBy;
    if (!who) return true;
    return who._id !== u._id;
  }

  // ---------------- actions ----------------

  makeGlobalAdmin(u: AdminUserRow): void {
    if (u.role === 'superadmin') return;
    if (u.isVerified !== true) {
      this.setRowError(u._id, 'User is not verified.');
      return;
    }

    // ✅ UI rule: only one global admin
    if (this.globalAdminExistsForOthers(u)) {
      this.setRowError(u._id, `Global admin already exists: ${this.globalAdminLabel()}`);
      return;
    }

    const payload: SetAdminPayload = { scope: 'global', adminRegions: [] };
    this.runPromote(u, payload);
  }

  makeRegionalAdmin(u: AdminUserRow): void {
    if (u.role === 'superadmin') return;
    if (u.isVerified !== true) {
      this.setRowError(u._id, 'User is not verified.');
      return;
    }

    this.ensureDraftRegions(u);
    const regions = this.getDraftRegions(u);

    if (!regions.length) {
      this.setRowError(u._id, 'Pick exactly 1 governorate.');
      return;
    }

    const payload: SetAdminPayload = { scope: 'regional', adminRegions: [regions[0]] };
    this.runPromote(u, payload);
  }

  removeAdmin(u: AdminUserRow): void {
    if (u.role !== 'admin') return;

    this.loading.set(true);
    this.error.set(null);
    this.setRowError(u._id, null);

    this.api.demoteToUser(u._id).subscribe({
      next: (res) => {
        const updated = res.user;
        this.users.set(this.users().map((x) => (x._id === updated._id ? updated : x)));
        this.pickerOpenFor.set(null);
        this.loading.set(false);
        this.loadRegionStatus();
      },
      error: (err) => {
        this.loading.set(false);
        const msg = err?.error?.error || 'Failed to remove admin role.';
        this.setRowError(u._id, msg);
      },
    });
  }

  // ---------------- data loading ----------------

  private load(q: string): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.listUsers(q).subscribe({
      next: (items) => {
        const normalized = items.map((u) => ({
          ...u,
          adminRegions: Array.isArray(u.adminRegions) ? u.adminRegions : [],
          adminScope: (u.adminScope ?? null) as AdminScope | null,
        }));
        this.users.set(normalized);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error || 'Failed to load users.');
      },
    });
  }

  private loadRegionStatus(): void {
    this.api.regionsStatus().subscribe({
      next: (rows: RegionStatusRow[]) => {
        const map: RegionStatusMap = {};
        for (const r of rows || []) map[r.region] = r;
        this.regionStatus.set(map);
      },
      error: () => {},
    });
  }

  // ---------------- internal helpers ----------------

  private runPromote(u: AdminUserRow, payload: SetAdminPayload): void {
    this.loading.set(true);
    this.error.set(null);
    this.setRowError(u._id, null);

    this.api.promoteToAdmin(u._id, payload).subscribe({
      next: (res) => {
        const updated = res.user;

        const regions = Array.isArray(updated.adminRegions) ? updated.adminRegions : [];
        this.setDraftRegions(updated._id, regions.slice(0, 1));

        this.users.set(this.users().map((x) => (x._id === updated._id ? updated : x)));
        this.pickerOpenFor.set(null);
        this.loading.set(false);
        this.loadRegionStatus();
      },
      error: (err) => {
        this.loading.set(false);
        const msg = err?.error?.error || 'Failed to update admin role.';
        this.setRowError(u._id, msg);
      },
    });
  }

  private setRowError(userId: string, msg: string | null): void {
    this.rowError.set({ ...this.rowError(), [userId]: msg });
  }

  private ensureDraftRegions(u: AdminUserRow): void {
    const map = this.draftRegions();
    if (Array.isArray(map[u._id])) return;

    const fromAdmin = Array.isArray(u.adminRegions) ? u.adminRegions : [];
    if (fromAdmin.length) {
      this.setDraftRegions(u._id, [fromAdmin[0]]);
      return;
    }

    const home = this.getHomeRegion(u);
    this.setDraftRegions(u._id, home ? [home] : []);
  }

  private setDraftRegions(userId: string, regions: string[]): void {
    const cleaned = this.cleanRegions(regions);
    this.draftRegions.set({ ...this.draftRegions(), [userId]: cleaned.slice(0, 1) });
  }

  getDraftRegions(u: AdminUserRow): string[] {
    const map = this.draftRegions();
    return Array.isArray(map[u._id]) ? map[u._id] : [];
  }

  private cleanRegions(regions: string[]): string[] {
    const uniq = Array.from(new Set((regions ?? []).map((x) => String(x).trim()).filter(Boolean)));
    return uniq.filter((r) => this.allRegions.includes(r as any));
  }

  private getHomeRegion(u: AdminUserRow): string | null {
    const direct = String(u.region ?? '').trim();
    if (direct && this.allRegions.includes(direct as any)) return direct;

    const addr = String(u.address ?? '').trim();
    if (!addr) return null;

    const normAddr = this.norm(addr);
    for (const g of this.allRegions) {
      if (normAddr.includes(this.norm(g))) return g;
    }
    return null;
  }

  private norm(s: string): string {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
}