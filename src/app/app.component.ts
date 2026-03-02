// src/app/app.component.ts
import { Component, HostListener, OnInit, inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';

import { UiService } from './core/services/ui.service';
import { I18nService } from './core/services/i18n.service';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class App implements OnInit {
  readonly ui = inject(UiService);
  readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);

  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  // ✅ Language dropdown state (for globe button)
  langMenuOpen = false;

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.ui.initFromStorage();
    this.auth.initFromStorage();
    this.i18n.init(); // ✅ ensure language is applied on refresh
  }

  // ===== Language menu handlers =====
  toggleLangMenu(): void {
    this.langMenuOpen = !this.langMenuOpen;
  }

  closeLangMenu(): void {
    this.langMenuOpen = false;
  }

  setLangFromMenu(lang: 'fr' | 'en' | 'ar'): void {
    this.i18n.setLang(lang);
    this.closeLangMenu();
  }

  // Close dropdown on ESC
  @HostListener('document:keydown.escape')
  onEsc(): void {
    this.closeLangMenu();
  }

  // ✅ Initial = أول حرف من الاسم (prenom) + دعم عربي
  userInitial(): string {
    const u: any = this.auth.user?.() || null;
    const full = String(u?.fullName || '').trim();
    if (!full) return 'S';

    const firstWord = full.split(/\s+/)[0] || full;
    const firstChar = (firstWord.match(/[A-Za-z0-9\u0600-\u06FF]/)?.[0]) || firstWord[0] || 'S';
    return String(firstChar).toUpperCase();
  }

  // ✅ afficher nom + prenom
  userFullName(): string {
    const u: any = this.auth.user?.() || null;
    return String(u?.fullName || 'SANTÉ TN').trim();
  }

  roleLabel(): string {
    const role = this.auth.user?.()?.role || '';
    if (!role) return 'Guest';
    if (role === 'superadmin') return 'Super Admin';
    if (role === 'admin') return 'Admin';
    return 'User';
  }

  logout(): void {
    this.auth.logout();
    this.closeLangMenu();
    this.router.navigateByUrl('/login');
  }
}