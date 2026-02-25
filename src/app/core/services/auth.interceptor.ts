import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();

  // Detect /api even if request is absolute
  let path = req.url;
  try {
    path = new URL(req.url, 'http://local').pathname; // base needed for relative URLs
  } catch {
    // ignore parse errors
  }

  const isApi = path.startsWith('/api/');
  if (!isApi || !token) return next(req);

  return next(
    req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    })
  );
};
