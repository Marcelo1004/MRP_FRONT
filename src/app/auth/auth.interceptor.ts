import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { AuthService } from './auth.service';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.getToken();

  let authReq = req;
  if (token) {
    authReq = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(authReq).pipe(
    catchError((err: unknown) => {
      // 401 Unauthorized: token/sesión inválida -> cerrar sesión.
      // 403 Forbidden: permisos insuficientes -> NO cerrar sesión ni borrar token.
      if (err instanceof HttpErrorResponse && err.status === 401) {
        if (
          !auth.isSwitchingStore() &&
          !req.url.includes('/auth/login') &&
          !req.url.includes('/auth/register') &&
          !req.url.includes('/auth/select-organization') &&
          !req.url.includes('/auth/switch-organization')
        ) {
          auth.logout();
        }
      }
      return throwError(() => err);
    })
  );
};
