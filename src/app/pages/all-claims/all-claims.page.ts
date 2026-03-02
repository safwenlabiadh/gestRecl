import { Component, DestroyRef, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, Observable, combineLatest, of } from 'rxjs';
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
import { Claim } from '../../core/models/claim.model';

type ListVm = { loading: boolean; error: string | null; items: Claim[] };
type DetailVm = { loading: boolean; error: string | null; claim: Claim | null };

const TN_REGIONS = [
  'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba',
  'Kairouan', 'Kasserine', 'Kébili', 'Kef', 'Mahdia', 'Manouba', 'Medenine',
  'Monastir', 'Nabeul', 'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse',
  'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
] as const;

type SortMode = 'createdAt_desc' | 'createdAt_asc' | 'region_asc' | 'region_desc';

@Component({
  selector: 'app-all-claims-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePipe],
  templateUrl: './all-claims.page.html',
  styleUrls: ['./all-claims.page.css'],
})
export class AllClaimsPageComponent {
  private api = inject(ApiService);
  private ui = inject(UiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  regions = TN_REGIONS;

  searchCtrl = new FormControl<string>('', { nonNullable: true });
  regionCtrl = new FormControl<string>('', { nonNullable: true }); // '' => all regions
  sortCtrl = new FormControl<SortMode>('createdAt_desc', { nonNullable: true });

  selectedId: string | null = null;
  private refresh$ = new BehaviorSubject<number>(0);

  private selectedId$: Observable<string | null> = this.route.queryParamMap.pipe(
    map((m) => m.get('id')),
    distinctUntilChanged(),
    tap((id) => (this.selectedId = id)),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  private search$ = this.searchCtrl.valueChanges.pipe(
    startWith(this.searchCtrl.value),
    debounceTime(250),
    map((v) => v.trim()),
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  private region$ = this.regionCtrl.valueChanges.pipe(
    startWith(this.regionCtrl.value),
    map((v) => v.trim()),
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  private sort$ = this.sortCtrl.valueChanges.pipe(
    startWith(this.sortCtrl.value),
    distinctUntilChanged(),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  private mapSort(mode: SortMode): { sortBy: 'createdAt' | 'region'; order: 'asc' | 'desc' } {
    switch (mode) {
      case 'createdAt_asc': return { sortBy: 'createdAt', order: 'asc' };
      case 'region_asc': return { sortBy: 'region', order: 'asc' };
      case 'region_desc': return { sortBy: 'region', order: 'desc' };
      default: return { sortBy: 'createdAt', order: 'desc' };
    }
  }

  readonly listVm$: Observable<ListVm> = combineLatest([this.search$, this.region$, this.sort$, this.refresh$]).pipe(
    switchMap(([q, region, sortMode]) => {
      const s = this.mapSort(sortMode);
      return this.api.listPublicClaims(q, {
        region: region || undefined,
        sortBy: s.sortBy,
        order: s.order,
      }).pipe(
        timeout(8000),
        map((items) => ({ loading: false, error: null, items: items ?? [] })),
        startWith({ loading: true, error: null, items: [] }),
        catchError(() => of({ loading: false, error: 'Failed to load tickets.', items: [] }))
      );
    }),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  readonly detailVm$: Observable<DetailVm> = combineLatest([this.selectedId$, this.refresh$]).pipe(
    switchMap(([id]) => {
      if (!id) return of({ loading: false, error: null, claim: null });

      return this.api.getPublicClaim(id).pipe(
        timeout(8000),
        map((claim) => ({ loading: false, error: null, claim })),
        startWith({ loading: true, error: null, claim: null }),
        catchError((err: any) => {
          if (err?.status === 400 || err?.status === 404) this.clearSelection();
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

  short(s: string, n = 92): string {
    if (!s) return '';
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }

  copyTracking(tracking: string): void {
    if (!tracking) return;
    navigator.clipboard?.writeText(tracking)
      .then(() => this.ui.toast('Tracking number copied.', 'success'))
      .catch(() => this.ui.toast('Copy failed.', 'error'));
  }
}