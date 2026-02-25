import { Component, DestroyRef, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, Observable, combineLatest, of } from 'rxjs';
import { I18nService } from '../../core/services/i18n.service';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  shareReplay,
  startWith,
  switchMap,
  tap,
  timeout,
} from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ApiService } from '../../core/services/api.service';
import { UiService } from '../../core/services/ui.service';
import { Claim, ProofMeta } from '../../core/models/claim.model';
import { AuthService } from '../../core/services/auth.service';

type ListVm = { loading: boolean; error: string | null; items: Claim[] };
type DetailVm = { loading: boolean; error: string | null; claim: Claim | null };

@Component({
  selector: 'app-admin-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePipe],
  templateUrl: './admin.page.html',
  styleUrls: ['./admin.page.css'],
})
export class AdminPageComponent {
  private api = inject(ApiService);
  readonly i18n = inject(I18nService);
  private ui = inject(UiService);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  searchCtrl = new FormControl<string>('', { nonNullable: true });

  selectedId: string | null = null;
  private refresh$ = new BehaviorSubject<number>(0);

  private selectedId$: Observable<string | null> = this.route.queryParamMap.pipe(
    map((m) => m.get('id')),
    distinctUntilChanged(),
    tap((id) => (this.selectedId = id)),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  private search$: Observable<string> = this.searchCtrl.valueChanges.pipe(
    startWith(this.searchCtrl.value),
    debounceTime(250),
    map((v) => v.trim()),
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  // ✅ ADMIN PAGE MUST ALWAYS SHOW ALL CLAIMS
  // So: we never pass { mine: true } here.
  readonly listVm$: Observable<ListVm> = combineLatest([this.search$, this.refresh$]).pipe(
    switchMap(([q]) =>
      this.api.listClaims(q, { mine: false }).pipe(
        timeout(8000),
        map((items) => ({ loading: false, error: null, items: items ?? [] })),
        startWith({ loading: true, error: null, items: [] }),
        catchError(() =>
          of({ loading: false, error: 'Failed to load tickets (timeout/network).', items: [] })
        )
      )
    ),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly detailVm$: Observable<DetailVm> = combineLatest([this.selectedId$, this.refresh$]).pipe(
    switchMap(([id]) => {
      if (!id) return of({ loading: false, error: null, claim: null });

      // ✅ No mine flag => admin can open any ticket in Admin console
      return this.api.getClaim(id, { mine: false }).pipe(
        timeout(8000),
        map((claim) => ({ loading: false, error: null, claim })),
        startWith({ loading: true, error: null, claim: null }),
        catchError((err: any) => {
          if (err?.status === 400 || err?.status === 404) {
            this.clearSelection();
          }
          return of({ loading: false, error: 'Failed to load ticket details.', claim: null });
        })
      );
    }),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  ngOnInit(): void {
    this.selectedId$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  refresh(): void {
    this.refresh$.next(this.refresh$.value + 1);
  }

  open(id: string): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { id },
      queryParamsHandling: 'merge',
    });
  }

  clearSelection(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { id: null },
      queryParamsHandling: 'merge',
    });
  }

  clearSearch(): void {
    this.searchCtrl.setValue('');
  }

  trackById(_: number, c: Claim): string {
    return c._id;
  }

  statusClass(status: string): string {
    const s = (status || '').toLowerCase();
    if (s.includes('rés') || s.includes('res') || s.includes('clôt')) return 'badge--success';
    if (s.includes('rejet')) return 'badge--danger';
    if (s.includes('cours')) return 'badge--warn';
    if (s.includes('envoy')) return 'badge--info';
    return 'badge--neutral';
  }

  typeLabel(c: Claim): string {
    return c?.data?.type === 'produit' ? 'Produit' : 'Service';
  }

  typePillClass(c: Claim): string {
    return c?.data?.type === 'produit' ? 'pill--purple' : 'pill--teal';
  }

  short(s: string, n = 90): string {
    if (!s) return '';
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }

  bytes(size?: number): string {
    const v0 = typeof size === 'number' && isFinite(size) ? size : 0;
    const units = ['B', 'KB', 'MB', 'GB'];
    let v = v0;
    let i = 0;
    while (v >= 1024 && i < units.length - 1) {
      v /= 1024;
      i++;
    }
    return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  }

  openProof(claimId: string, f: ProofMeta): void {
    if (!claimId || !f?.id) return;

    const win = window.open('', '_blank');
    this.api.getClaimProof(claimId, f.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        if (win) win.location.href = url;
      },
      error: (err) => {
        console.error('[getClaimProof]', err);
        if (win) win.close();
        this.ui.toast('Failed to open file.', 'error');
      },
    });
  }

  copyTracking(tracking: string): void {
    if (!tracking) return;
    navigator.clipboard?.writeText(tracking)
      .then(() => this.ui.toast('Tracking number copied.', 'success'))
      .catch(() => this.ui.toast('Copy failed.', 'error'));
  }

  extraEntries(claim: Claim | null): Array<{ key: string; value: any }> {
    const extra = claim?.data?.extra || {};
    return Object.keys(extra).map((k) => ({ key: k, value: (extra as any)[k] }));
  }

  // Optional "Mine" marker (safe with index signature)
  isMine(c: Claim): boolean {
    const myCin = String(this.auth.user()?.cin ?? '').trim();
    const extra = (c?.data?.extra ?? {}) as Record<string, any>;
    const claimCin = String(extra['cin'] ?? '').trim();
    return !!myCin && myCin === claimCin;
  }
}
