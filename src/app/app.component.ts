import { Component, OnInit, inject, PLATFORM_ID } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';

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

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.ui.initFromStorage();
    this.auth.initFromStorage();
  }

  logout(): void {
    this.auth.logout();

    // Optional: clear any draft if you want (only if you have such key)
    // localStorage.removeItem('sante_draft_v3');

    // Ensure we land on login and refresh UI state cleanly
    this.router.navigateByUrl('/login');
  }
}