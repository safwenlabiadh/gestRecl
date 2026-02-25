
import { Injectable, signal, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

type Theme = 'light' | 'dark';
type ToastType = 'info' | 'success' | 'error';

@Injectable({ providedIn: 'root' })
export class UiService {
  private platformId = inject(PLATFORM_ID);
  private isBrowser = isPlatformBrowser(this.platformId);

  theme = signal<Theme>('light');
  bigText = signal<boolean>(false);

  toastState = signal<{ open: boolean; message: string; type: ToastType }>({
    open: false,
    message: '',
    type: 'info',
  });

  initFromStorage(): void {
    // SSR-safe: do nothing on server
    if (!this.isBrowser) return;

    const t = (localStorage.getItem('sante_tn_theme') as Theme) || 'light';
    const bt = localStorage.getItem('sante_tn_bigText') === '1';

    this.setTheme(t);
    this.setBigText(bt);
  }

  toggleTheme(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  toggleBigText(): void {
    this.setBigText(!this.bigText());
  }

  setTheme(t: Theme): void {
    this.theme.set(t);

    if (!this.isBrowser) return;
    localStorage.setItem('sante_tn_theme', t);
    document.documentElement.dataset['theme'] = t;
  }

  setBigText(v: boolean): void {
    this.bigText.set(v);

    if (!this.isBrowser) return;
    localStorage.setItem('sante_tn_bigText', v ? '1' : '0');
    document.documentElement.classList.toggle('big-text', v);
  }

  toast(message: string, type: ToastType = 'info'): void {
    this.toastState.set({ open: true, message, type });

    // In SSR, window might not exist, so use globalThis timers safely
    const g: any = globalThis as any;
    if (g && typeof g.clearTimeout === 'function') {
      g.clearTimeout((this as any)._toastTimer);
      (this as any)._toastTimer = g.setTimeout(() => this.clearToast(), 3500);
    }
  }

  clearToast(): void {
    this.toastState.set({ open: false, message: '', type: 'info' });
  }
}
