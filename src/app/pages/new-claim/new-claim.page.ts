import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  PLATFORM_ID,
  computed,
  inject,
  signal,
  OnInit,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  FormRecord,
} from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';

import { I18nService } from '../../core/services/i18n.service';
import { FlatpickrDirective } from '../../core/services/flatpickr.directive';
import { ApiService } from '../../core/services/api.service';
import { UiService } from '../../core/services/ui.service';
import { AuthService } from '../../core/services/auth.service';

import type { ProofMeta } from '../../core/models/claim.model';
import {
  type ClaimType,
  type NomenclatureItem,
  type CaseTemplate,
  NOMENCLATURE,
  OPERATOR_SUGGESTIONS,
  getCaseTemplateForSousDomaine,
} from '../../core/claims-nomenclature';

type Draft = {
  savedAt: string;
  step: number;
  form: any;
  preuves: ProofMeta[];
};

type ReporterRole = 'victim' | 'witness' | 'relative' | 'professional' | 'other';
type Severity = 'low' | 'normal' | 'high' | 'critical';

type ExtraFieldType =
  | 'text'
  | 'textarea'
  | 'select'
  | 'date'
  | 'time'
  | 'number'
  | 'tel'
  | 'email'
  | 'checkbox';

type ExtraField = {
  id: string;
  label: string;
  type?: ExtraFieldType;
  placeholder?: string;
  options?: string[];
  hint?: string;
  group?: string;
  defaultValue?: string;
};

type FieldGroup = { title: string; fields: ExtraField[] };

@Component({
  selector: 'app-new-claim-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FlatpickrDirective],
  templateUrl: './new-claim.page.html',
  styleUrls: ['./new-claim.page.css'],
})
export class NewClaimPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly i18n = inject(I18nService);

  // ✅ auth
  private readonly auth = inject(AuthService);
  readonly isLoggedIn = computed(() => this.auth.isLoggedIn());
  readonly me = computed(() => this.auth.user());

  // ✅ contact readonly when logged in and user has a stored phone/email
  readonly contactReadonly = computed(() => {
    const logged = this.auth.isLoggedIn();
    const u = this.auth.user();
    const best = String(u?.phone ?? '').trim() || String(u?.email ?? '').trim();
    return !!(logged && best);
  });

  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  // ---------- state ----------
  readonly step = signal<number>(1);
  readonly progressPct = computed(() => Math.round((this.step() / 5) * 100));

  readonly secteurs = signal<NomenclatureItem[]>(NOMENCLATURE.produit);
  readonly sousOptions = signal<string[]>([]);
  readonly operatorSuggestions = signal<string[]>([]);
  readonly template = signal<CaseTemplate>(getCaseTemplateForSousDomaine(''));

  readonly preuveMetas = signal<ProofMeta[]>([]);
  readonly preuveFiles = signal<File[]>([]);
  readonly draftLabel = signal<string>('Aucun brouillon');

  readonly regionsTN: string[] = [
    'Ariana','Béja','Ben Arous','Bizerte','Gabès','Gafsa','Jendouba','Kairouan','Kasserine','Kébili',
    'Le Kef','Mahdia','La Manouba','Medenine','Monastir','Nabeul','Sfax','Sidi Bouzid','Siliana',
    'Sousse','Tataouine','Tozeur','Tunis','Zaghouan'
  ];

  // Realistic evidence taxonomy
  readonly evidenceOptions: string[] = [
    'Photo',
    'Vidéo',
    'Audio',
    'Capture écran',
    'Facture / ticket',
    'Ordonnance',
    'SMS / WhatsApp',
    'Email',
    'Document officiel',
    'Témoin',
    'Autre',
  ];

  // Main issue categories
  private readonly ISSUE_CATEGORIES: Record<ClaimType, string[]> = {
    produit: [
      'Rupture / indisponibilité (produit manquant)',
      'Produit périmé / date dépassée',
      'Prix abusif / surfacturation',
      'Produit suspect / contrefaçon',
      'Refus de vente / discrimination',
      'Mauvaise conservation (chaîne du froid, stockage)',
      'Erreur de délivrance (mauvais produit/dosage)',
      'Absence de facture / refus de ticket',
      'Comportement / service au comptoir',
      'Autre',
    ],
    service: [
      'Attente excessive / retard',
      'Refus de prise en charge',
      'Mauvais accueil / comportement',
      'Erreur administrative (dossier, rendez-vous, orientation)',
      'Acte médical / soin problématique',
      'Facturation / paiement abusif',
      'Manque d’hygiène / sécurité',
      'Manque d’information / consentement',
      'Discrimination / mauvaise conduite',
      'Autre',
    ],
  };

  private readonly extraDetails = new FormRecord<FormControl<string>>({});

  // ---------- form ----------
  readonly form = new FormGroup({
    // Step 1 - core
    type: new FormControl<ClaimType>('produit', { nonNullable: true }),
    domaine: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    sousDomaine: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),

    // identity (stored inside data.extra)
    fullName: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3), Validators.maxLength(120)],
    }),
    cin: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{8}$/)],
    }),
    declarationAccepted: new FormControl<boolean>(false, {
      nonNullable: true,
      validators: [Validators.requiredTrue],
    }),

    role: new FormControl<ReporterRole>('victim', { nonNullable: true }),
    scope: new FormControl<'once' | 'repeated' | 'ongoing' | 'unknown'>('once', { nonNullable: true }),

    prestataire: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(160)],
    }),

    // ✅ REQUIRED NOW
    region: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(80)],
    }),
    // ✅ REQUIRED NOW
    address: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3), Validators.maxLength(200)],
    }),

    dateIncident: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    timeIncident: new FormControl<string>('', { nonNullable: true }),

    designation: new FormControl<string>('', { nonNullable: true }),
    serviceDept: new FormControl<string>('', { nonNullable: true }),
    productDetails: new FormControl<string>('', { nonNullable: true }),

    description: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(15), Validators.maxLength(800)],
    }),

    // Step 2
    issueCategory: new FormControl<string>('', { nonNullable: true }),
    issueCategoryOther: new FormControl<string>('', { nonNullable: true }),
    severity: new FormControl<Severity>('normal', { nonNullable: true }),

    // Step 3
    evidenceTypes: new FormControl<string[]>([], { nonNullable: true }),
    witnessInfo: new FormControl<string>('', { nonNullable: true }),

    // Step 4
    canal: new FormControl<string>('', { nonNullable: true }),
    contact: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(6), Validators.maxLength(160)],
    }),

    stepsTaken: new FormControl<string>('', { nonNullable: true }),
    impactDetails: new FormControl<string>('', { nonNullable: true }),
    wantedResolution: new FormControl<string>('', { nonNullable: true }),

    // template-driven extras
    extraDetails: this.extraDetails,
  });

  ngOnInit(): void {
    // react to type
    this.form.controls.type.valueChanges
      .pipe(startWith(this.form.controls.type.value), takeUntilDestroyed(this.destroyRef))
      .subscribe((t) => this.applyType(t, false));

    // react to domaine
    this.form.controls.domaine.valueChanges
      .pipe(startWith(this.form.controls.domaine.value), takeUntilDestroyed(this.destroyRef))
      .subscribe((d) => this.applyDomaine(d, false));

    // react to sousDomaine
    this.form.controls.sousDomaine.valueChanges
      .pipe(startWith(this.form.controls.sousDomaine.value), takeUntilDestroyed(this.destroyRef))
      .subscribe((sous) => this.applySousDomaine(sous));

    // CIN: keep only digits, max 8
    this.form.controls.cin.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((raw) => {
        const digits = String(raw ?? '').replace(/\D+/g, '').slice(0, 8);
        if (digits !== raw) this.form.controls.cin.setValue(digits, { emitEvent: false });
      });

    // ✅ clear issueCategoryOther unless issueCategory == 'Autre'
    this.form.controls.issueCategory.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((v) => {
        if (v !== 'Autre') {
          this.form.controls.issueCategoryOther.setValue('', { emitEvent: false });
        }
      });

    // restore draft if exists
    this.restoreDraft();

    // enforce logged-in identity/contact
    this.applyReporterFromAuth();
  }

  // ✅ Prefill + enforce identity from logged-in user
  applyReporterFromAuth(): void {
    const logged = this.auth.isLoggedIn();
    const u = this.auth.user();

    if (!logged || !u) {
      this.form.controls.fullName.enable({ emitEvent: false });
      this.form.controls.cin.enable({ emitEvent: false });
      this.form.controls.contact.enable({ emitEvent: false });
      return;
    }

    // Always enforce identity (anti-spoof)
    if (u.fullName) this.form.controls.fullName.setValue(u.fullName, { emitEvent: false });
    if (u.cin) this.form.controls.cin.setValue(String(u.cin), { emitEvent: false });

    // Lock identity fields when logged in
    this.form.controls.fullName.disable({ emitEvent: false });
    this.form.controls.cin.disable({ emitEvent: false });

    // Contact: autofill if empty/pristine
    const phone = String(u.phone ?? '').trim();
    const email = String(u.email ?? '').trim();
    const best = phone || email;

    const cur = String(this.form.controls.contact.value ?? '').trim();
    const shouldAutofill = !cur || this.form.controls.contact.pristine;

    if (best && shouldAutofill) {
      this.form.controls.contact.setValue(best, { emitEvent: false });
    }

    // keep enabled; readonly is handled in template
    this.form.controls.contact.enable({ emitEvent: false });
  }

  // ---------- derived UI ----------
  issueCategories(): string[] {
    return this.ISSUE_CATEGORIES[this.form.controls.type.value];
  }

  descCount(): string {
    return `${this.form.controls.description.value.length} / 800`;
  }

  // Group extra fields by "group"
  readonly extraGroups = computed<FieldGroup[]>(() => {
    const raw = (this.template().details?.extraFields ?? []) as ExtraField[];
    if (!raw.length) return [];

    const map = new Map<string, ExtraField[]>();
    for (const f of raw) {
      const key = f.group || 'Détails spécifiques';
      const arr = map.get(key) ?? [];
      arr.push(f);
      map.set(key, arr);
    }
    return Array.from(map.entries()).map(([title, fields]) => ({ title, fields }));
  });

  // ---------- stepper ----------
  goStep(target: number): void {
    const t = Math.max(1, Math.min(5, target));

    if (t > 1 && !this.validateStep1()) return;
    if (t >= 5 && !this.validateRequiredBeforeReview()) return;

    this.step.set(t);
  }

  next(): void {
    this.goStep(this.step() + 1);
  }

  prev(): void {
    this.goStep(this.step() - 1);
  }

  private validateStep1(): boolean {
    this.form.controls.domaine.markAsTouched();
    this.form.controls.sousDomaine.markAsTouched();
    this.form.controls.prestataire.markAsTouched();
    this.form.controls.dateIncident.markAsTouched();
    this.form.controls.region.markAsTouched();
    this.form.controls.address.markAsTouched();
    this.form.controls.description.markAsTouched();

    // identity only required when not logged in
    if (!this.auth.isLoggedIn()) {
      this.form.controls.fullName.markAsTouched();
      this.form.controls.cin.markAsTouched();

      if (this.form.controls.fullName.invalid) {
        this.ui.toast('Nom & prénom requis.', 'error');
        return false;
      }
      if (this.form.controls.cin.invalid) {
        this.ui.toast('CIN requis (8 chiffres).', 'error');
        return false;
      }
    }

    if (this.form.controls.domaine.invalid) {
      this.ui.toast('Choisissez un domaine.', 'error');
      return false;
    }
    if (this.form.controls.sousDomaine.invalid) {
      this.ui.toast('Choisissez un sous-domaine.', 'error');
      return false;
    }
    if (this.form.controls.prestataire.invalid) {
      this.ui.toast('Prestataire requis.', 'error');
      return false;
    }
    if (this.form.controls.dateIncident.invalid) {
      this.ui.toast('Date de l’incident requise.', 'error');
      return false;
    }
    if (this.form.controls.region.invalid) {
      this.ui.toast('Ville / Région requise.', 'error');
      return false;
    }
    if (this.form.controls.address.invalid) {
      this.ui.toast('Adresse requise.', 'error');
      return false;
    }
    if (this.form.controls.description.invalid) {
      this.ui.toast('Description requise (min 15 caractères).', 'error');
      return false;
    }
    return true;
  }

  private validateRequiredBeforeReview(): boolean {
    this.form.controls.fullName.markAsTouched();
    this.form.controls.cin.markAsTouched();

    this.form.controls.prestataire.markAsTouched();
    this.form.controls.dateIncident.markAsTouched();
    this.form.controls.region.markAsTouched();
    this.form.controls.address.markAsTouched();
    this.form.controls.contact.markAsTouched();

    if (this.form.controls.fullName.invalid) {
      this.ui.toast('Nom & prénom requis.', 'error');
      this.step.set(1);
      return false;
    }
    if (this.form.controls.cin.invalid) {
      this.ui.toast('CIN requis (8 chiffres).', 'error');
      this.step.set(1);
      return false;
    }
    if (this.form.controls.prestataire.invalid) {
      this.ui.toast('Prestataire requis.', 'error');
      this.step.set(1);
      return false;
    }
    if (this.form.controls.dateIncident.invalid) {
      this.ui.toast('Date de l’incident requise.', 'error');
      this.step.set(1);
      return false;
    }
    if (this.form.controls.region.invalid) {
      this.ui.toast('Ville / Région requise.', 'error');
      this.step.set(1);
      return false;
    }
    if (this.form.controls.address.invalid) {
      this.ui.toast('Adresse requise.', 'error');
      this.step.set(1);
      return false;
    }
    if (this.form.controls.contact.invalid) {
      this.ui.toast('Contact requis (téléphone ou email).', 'error');
      this.step.set(4);
      return false;
    }
    return true;
  }

  // ---------- type / domaine / sous ----------
  setType(t: ClaimType): void {
    this.form.controls.type.setValue(t);
    this.form.controls.domaine.setValue('');
    this.form.controls.sousDomaine.setValue('');

    // cleanup step2
    this.form.controls.issueCategory.setValue('');
    this.form.controls.issueCategoryOther.setValue('');
  }

  setRole(r: ReporterRole): void {
    this.form.controls.role.setValue(r);
  }

  private applyType(t: ClaimType, reset: boolean): void {
    this.secteurs.set(NOMENCLATURE[t]);
    if (reset) {
      this.form.controls.domaine.setValue('');
      this.form.controls.sousDomaine.setValue('');
      this.sousOptions.set([]);
    }
  }

  applyDomaine(domaine: string, resetSous = true): void {
    const all = this.secteurs();
    const found = all.find((x: { secteur: string; sous: string[] }) => x.secteur === domaine);

    const sous = found?.sous ?? [];
    this.sousOptions.set(sous);

    if (resetSous) {
      this.form.controls.sousDomaine.setValue('');
    }

    this.applySousDomaine(this.form.controls.sousDomaine.value);
  }

  extraDetailCtrl(id: string): FormControl<string> {
    const existing = this.form.controls.extraDetails.get(id) as FormControl<string> | null;
    if (existing) return existing;

    const c = new FormControl<string>('', { nonNullable: true });
    this.extraDetails.addControl(id, c);
    return c;
  }

  applySousDomaine(sous: string): void {
    this.operatorSuggestions.set(OPERATOR_SUGGESTIONS[sous] ?? []);
    const tpl = getCaseTemplateForSousDomaine(sous);
    this.template.set(tpl);
    this.syncExtraControls(tpl);
  }

  private syncExtraControls(tpl: CaseTemplate): void {
    const fields = (tpl.details?.extraFields ?? []) as ExtraField[];
    const keep = new Set(fields.map((f) => f.id));

    for (const key of Object.keys(this.extraDetails.controls)) {
      if (!keep.has(key)) this.extraDetails.removeControl(key);
    }

    for (const f of fields) {
      if (!Object.prototype.hasOwnProperty.call(this.extraDetails.controls, f.id)) {
        this.extraDetails.addControl(
          f.id,
          new FormControl<string>(f.defaultValue ?? '', { nonNullable: true })
        );
      }
    }
  }

  // ---------- evidence types ----------
  isEvidenceChecked(label: string): boolean {
    return this.form.controls.evidenceTypes.value.includes(label);
  }

  toggleEvidence(label: string, checked: boolean): void {
    const cur = this.form.controls.evidenceTypes.value.slice();
    const idx = cur.indexOf(label);

    if (checked && idx === -1) cur.push(label);
    if (!checked && idx >= 0) cur.splice(idx, 1);

    this.form.controls.evidenceTypes.setValue(cur);

    // ✅ clear witness text if "Témoin" unchecked
    if (label === 'Témoin' && !checked) {
      this.form.controls.witnessInfo.setValue('', { emitEvent: false });
    }
  }

  // ---------- preuves (files + metadata) ----------
  onFilesSelected(ev: Event): void {
    const input = ev.target as HTMLInputElement | null;
    const files = input?.files ? Array.from(input.files) : [];
    if (!files.length) return;

    const nextMetas = this.preuveMetas().slice();
    const nextFiles = this.preuveFiles().slice();
    for (const f of files) {
      if (nextMetas.length >= 10) break;
      nextMetas.push({ name: f.name, type: f.type || 'application/octet-stream', size: f.size || 0 });
      nextFiles.push(f);
    }
    this.preuveMetas.set(nextMetas);
    this.preuveFiles.set(nextFiles);

    if (input) input.value = '';
  }

  removeProof(idx: number): void {
    const nextMetas = this.preuveMetas().slice();
    const nextFiles = this.preuveFiles().slice();
    nextMetas.splice(idx, 1);
    nextFiles.splice(idx, 1);
    this.preuveMetas.set(nextMetas);
    this.preuveFiles.set(nextFiles);
  }

  bytes(size: number): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let v = Number.isFinite(size) ? size : 0;
    let i = 0;
    while (v >= 1024 && i < units.length - 1) {
      v /= 1024;
      i++;
    }
    return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  }

  // ---------- draft ----------
  private readonly DRAFT_KEY = 'sante_draft_v3';

  saveDraft(): void {
    if (!this.isBrowser) return;

    const raw = this.form.getRawValue();
    const d: Draft = {
      savedAt: new Date().toISOString(),
      step: this.step(),
      form: raw,
      preuves: this.preuveMetas(),
    };
    localStorage.setItem(this.DRAFT_KEY, JSON.stringify(d));
    this.draftLabel.set(`Brouillon: ${new Date(d.savedAt).toLocaleString('fr-FR')}`);
    this.ui.toast('Brouillon enregistré.', 'success');
  }

  clearDraft(): void {
    if (!this.isBrowser) return;
    localStorage.removeItem(this.DRAFT_KEY);
    this.draftLabel.set('Aucun brouillon');
    this.ui.toast('Brouillon supprimé.', 'info');
  }

  private restoreDraft(): void {
    if (!this.isBrowser) return;

    const raw = localStorage.getItem(this.DRAFT_KEY);
    if (!raw) return;

    try {
      const d = JSON.parse(raw) as Draft;
      const f = d.form ?? {};

      // restore type/domaine/sous first
      const t: ClaimType = f.type === 'service' ? 'service' : 'produit';
      this.form.controls.type.setValue(t, { emitEvent: false });
      this.applyType(t, false);

      const domaine = String(f.domaine ?? '');
      this.form.controls.domaine.setValue(domaine, { emitEvent: false });
      this.applyDomaine(domaine, false);

      const sous = String(f.sousDomaine ?? '');
      this.form.controls.sousDomaine.setValue(sous, { emitEvent: false });
      this.applySousDomaine(sous);

      // patch everything else (except extraDetails)
      const { extraDetails, ...rest } = f;
      this.form.patchValue(rest, { emitEvent: false });

      // patch extraDetails once controls exist
      this.form.controls.extraDetails.patchValue(extraDetails ?? {}, { emitEvent: false });

      this.preuveMetas.set(Array.isArray(d.preuves) ? d.preuves : []);
      this.preuveFiles.set([]); // can't restore file objects
      this.step.set(Number(d.step) || 1);
      this.draftLabel.set(`Brouillon: ${new Date(d.savedAt).toLocaleString('fr-FR')}`);

      this.ui.toast('Brouillon restauré.', 'info');
    } catch {
      // ignore bad draft
    }
  }

  // ---------- submit ----------
  submit(): void {
    this.applyReporterFromAuth();

    this.form.markAllAsTouched();

    if (!this.validateStep1()) return;
    if (!this.validateRequiredBeforeReview()) return;

    if (this.form.controls.declarationAccepted.invalid) {
      this.form.controls.declarationAccepted.markAsTouched();
      this.step.set(5);
      this.ui.toast('Vous devez accepter la déclaration sur l’honneur.', 'error');
      return;
    }

    if (this.form.invalid) {
      this.ui.toast('Veuillez corriger les champs obligatoires.', 'error');
      return;
    }

    const v = this.form.getRawValue();

    // Extra details (template-driven) => keep non-empty strings
    const extraDetailsRaw = (v.extraDetails ?? {}) as Record<string, string>;
    const extraDetails: Record<string, any> = {};
    for (const k of Object.keys(extraDetailsRaw)) {
      const val = String(extraDetailsRaw[k] ?? '').trim();
      if (val) extraDetails[k] = val;
    }

    const issueCategorySelected = (v.issueCategory || '').trim();
    const issueCategoryOther = (v.issueCategoryOther || '').trim();
    const issueCategoryFinal =
      issueCategorySelected === 'Autre' ? issueCategoryOther : issueCategorySelected;

    const extra: Record<string, any> = {
      ...extraDetails,

      fullName: (v.fullName || '').trim(),
      cin: (v.cin || '').trim(),
      declarationAccepted: !!v.declarationAccepted,

      role: v.role,
      scope: v.scope,
      timeIncident: (v.timeIncident || '').trim(),

      issueCategory: issueCategoryFinal,
      issueCategorySelected,
      issueCategoryOther,
      severity: v.severity,

      serviceDept: (v.serviceDept || '').trim(),
      productDetails: (v.productDetails || '').trim(),

      evidenceTypes: Array.isArray(v.evidenceTypes) ? v.evidenceTypes : [],
      witnessInfo: (v.witnessInfo || '').trim(),

      stepsTaken: (v.stepsTaken || '').trim(),
      impactDetails: (v.impactDetails || '').trim(),
      wantedResolution: (v.wantedResolution || '').trim(),
    };

    // attach logged-in user info
    const u = this.auth.user();
    if (this.auth.isLoggedIn() && u) {
      extra['userId'] = u._id ?? u.id;
      if (u.email) extra['reporterEmail'] = u.email;
      if (u.phone) extra['reporterPhone'] = u.phone;
    }

    // remove empty values in extra
    for (const key of Object.keys(extra)) {
      const val = extra[key];
      const isEmptyString = typeof val === 'string' && val.trim() === '';
      const isEmptyArray = Array.isArray(val) && val.length === 0;
      if (val === null || val === undefined || isEmptyString || isEmptyArray) delete extra[key];
    }

    const payload = {
      data: {
        type: v.type,
        domaine: v.domaine,
        sousDomaine: v.sousDomaine,

        designation: (v.designation || '').trim(),
        description: (v.description || '').trim(),

        // we keep it empty (since you removed the step2 checkbox block)
        nature: [],
        preuves: [],

        prestataire: (v.prestataire || '').trim(),
        canal: (v.canal || '').trim(),

        region: (v.region || '').trim(),
        address: (v.address || '').trim(),
        dateIncident: (v.dateIncident || '').trim(),
        contact: (v.contact || '').trim(),

        extra,
      },
    };

    this.api.createClaim(payload).subscribe({
      next: (created) => {
        // ✅ Store guest CIN for future lookups
        const cin = (v.cin || '').trim();
        if (cin) {
          this.api.setGuestCin(cin);
        }

        const files = this.preuveFiles();
        if (!files.length) {
          this.ui.toast('Signalement envoyé ✅', 'success');
          this.clearDraft();
          this.router.navigate(['/claims'], { queryParams: { id: created._id } });
          return;
        }

        this.api.uploadClaimProofs(created._id, files).subscribe({
          next: () => {
            this.ui.toast('Signalement envoyé ✅', 'success');
            this.clearDraft();
            this.router.navigate(['/claims'], { queryParams: { id: created._id } });
          },
          error: (err) => {
            console.error('[uploadProofs]', err);
            this.ui.toast('Ticket créé, mais échec du téléversement des fichiers.', 'error');
            this.clearDraft();
            this.router.navigate(['/claims'], { queryParams: { id: created._id } });
          },
        });
      },
      error: (err) => {
        console.error('[createClaim]', err);
        const msg = err?.error?.error || 'Échec envoi. Vérifiez backend/proxy.';
        this.ui.toast(msg, 'error');
      },
    });
  }
}
