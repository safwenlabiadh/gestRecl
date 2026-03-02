import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';

import { ProfileService, UserSafe } from '../../core/services/profile.service';
import { I18nService } from '../../core/services/i18n.service';

const TN_GOVERNORATES = [
  'Ariana', 'Béja', 'Ben Arous', 'Bizerte', 'Gabès', 'Gafsa', 'Jendouba',
  'Kairouan', 'Kasserine', 'Kébili', 'Kef', 'Mahdia', 'Manouba', 'Medenine',
  'Monastir', 'Nabeul', 'Sfax', 'Sidi Bouzid', 'Siliana', 'Sousse',
  'Tataouine', 'Tozeur', 'Tunis', 'Zaghouan',
];

function matchPasswords(group: AbstractControl): ValidationErrors | null {
  const np = group.get('newPassword')?.value ?? '';
  const cp = group.get('confirmPassword')?.value ?? '';
  if (!np || !cp) return null;
  return np === cp ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.css'],
})
export class ProfilePage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly profile = inject(ProfileService);

  readonly i18n = inject(I18nService);

  user: UserSafe | null = null;

  loading = false;
  savingProfile = false;
  savingPwd = false;

  okMsg = '';
  errMsg = '';

  readonly governorates = TN_GOVERNORATES;

  // ✅ nonNullable => no nulls
  profileForm = this.fb.nonNullable.group({
    phone: ['', [Validators.required, Validators.pattern(/^\d{8}$/)]],
    region: ['', [Validators.required]],
    address: ['', [Validators.required, Validators.minLength(3)]],
  });

  // ✅ nonNullable here too
  pwdForm = this.fb.nonNullable.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [matchPasswords] }
  );

  ngOnInit(): void {
    this.load();
  }

  private setMsg(ok: string, err: string) {
    this.okMsg = ok;
    this.errMsg = err;
  }

  load() {
    this.loading = true;
    this.setMsg('', '');

    this.profile.me().subscribe({
      next: ({ user }) => {
        this.user = user;

        this.profileForm.patchValue({
          phone: user.phone ?? '',
          region: user.region ?? '',
          address: user.address ?? '',
        });

        this.loading = false;
      },
      error: (e) => {
        this.loading = false;
        this.setMsg('', e?.error?.error || this.i18n.t('profile_load_failed') || 'Failed to load profile.');
      },
    });
  }

  saveProfile() {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.savingProfile = true;
    this.setMsg('', '');

    const v = this.profileForm.getRawValue();

    const payload = {
      phone: v.phone.trim(),
      region: v.region,
      address: v.address.trim(),
    };

    this.profile.updateMe(payload).subscribe({
      next: ({ user }) => {
        this.user = user;
        this.savingProfile = false;
        this.setMsg(this.i18n.t('profile_updated'), '');
      },
      error: (e) => {
        this.savingProfile = false;
        this.setMsg('', e?.error?.error || this.i18n.t('profile_update_failed') || 'Update failed.');
      },
    });
  }

  changePassword() {
    if (this.pwdForm.invalid) {
      this.pwdForm.markAllAsTouched();
      return;
    }
    if (this.pwdForm.errors?.['passwordMismatch']) {
      this.setMsg('', this.i18n.t('password_mismatch'));
      return;
    }

    this.savingPwd = true;
    this.setMsg('', '');

    const v = this.pwdForm.getRawValue();

    this.profile
      .changePassword({
        currentPassword: v.currentPassword,
        newPassword: v.newPassword,
      })
      .subscribe({
        next: () => {
          this.savingPwd = false;
          this.pwdForm.reset();
          this.setMsg(this.i18n.t('profile_pwd_changed'), '');
        },
        error: (e) => {
          this.savingPwd = false;
          this.setMsg('', e?.error?.error || this.i18n.t('profile_pwd_change_failed') || 'Password change failed.');
        },
      });
  }

  c(name: string) {
    return this.profileForm.get(name);
  }

  p(name: string) {
    return this.pwdForm.get(name);
  }
}