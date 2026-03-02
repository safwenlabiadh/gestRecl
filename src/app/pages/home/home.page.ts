import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/services/i18n.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.css'],
})
export class HomePageComponent {
  i18n = inject(I18nService);

  readonly stats = [
    { value: '5000+', key: 'stats.processed' },
    { value: '98%', key: 'stats.satisfaction' },
    { value: '24h', key: 'stats.response_time' },
    { value: '50+', key: 'stats.institutions' },
  ];

  readonly features = [
    { icon: '📝', titleKey: 'features.submit.title', descriptionKey: 'features.submit.desc' },
    { icon: '🔍', titleKey: 'features.track.title', descriptionKey: 'features.track.desc' },
    { icon: '⚡', titleKey: 'features.fast.title', descriptionKey: 'features.fast.desc' },
    { icon: '🔒', titleKey: 'features.secure.title', descriptionKey: 'features.secure.desc' },
  ];

  readonly steps = [
    { number: '01', icon: '🧾', titleKey: 'steps.create.title', descriptionKey: 'steps.create.desc' },
    { number: '02', icon: '📝', titleKey: 'steps.submit.title', descriptionKey: 'steps.submit.desc' },
    { number: '03', icon: '🔄', titleKey: 'steps.track.title', descriptionKey: 'steps.track.desc' },
    { number: '04', icon: '✅', titleKey: 'steps.resolve.title', descriptionKey: 'steps.resolve.desc' },
  ];

  readonly testimonials = [
    { nameKey: 'testimonials.ahmed.name', roleKey: 'testimonials.ahmed.role', contentKey: 'testimonials.ahmed.content', rating: 5 },
    { nameKey: 'testimonials.fatma.name', roleKey: 'testimonials.fatma.role', contentKey: 'testimonials.fatma.content', rating: 5 },
    { nameKey: 'testimonials.mohamed.name', roleKey: 'testimonials.mohamed.role', contentKey: 'testimonials.mohamed.content', rating: 5 },
  ];

  trackByIndex = (i: number) => i;

  stars(n: number): unknown[] {
    return Array.from({ length: n });
  }

  /** ✅ Initial مرتبط بالترجمة (FR/EN => A/F/M ، AR => أ/ف/م حسب الاسم المترجم) */
  avatarInitial(nameKey: string): string {
    const name = (this.i18n.t(nameKey) || '').trim().replace(/[\u200E\u200F]/g, '');
    if (!name) return '?';

    for (const ch of name) {
      // Latin/Numbers + Arabic block
      if (/[A-Za-z0-9\u0600-\u06FF]/.test(ch)) return ch.toUpperCase();
    }
    return name[0]?.toUpperCase?.() ?? '?';
  }
}