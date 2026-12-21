import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, _state) => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    return true;
  }

  return router.createUrlTree(['/login']);
};

/**
 * Protege el dashboard y módulos internos contra ROLE_CLIENT.
 */
export const adminStaffGuard: CanActivateFn = (_route, _state) => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login']);
  }

  if (auth.hasAnyRole(['ROLE_CLIENT'])) {
    return router.createUrlTree(['/cliente/pedidos']);
  }

  if (auth.isPlatformUser()) {
    return router.createUrlTree(['/platform']);
  }

  return true;
};

/**
 * Guard para panel de administración de plataforma y moderación (/platform).
 * Solo permite acceso a ROLE_SUPERADMIN y ROLE_MODERATOR.
 */
export const platformGuard: CanActivateFn = (_route, _state) => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: _state.url } });
  }

  if (auth.isPlatformUser()) {
    return true;
  }

  if (auth.hasAnyRole(['ROLE_CLIENT'])) {
    return router.createUrlTree(['/cliente/pedidos']);
  }

  return router.createUrlTree(['/items']);
};

/**
 * Guard para el entorno cliente.
 */
export const clientGuard: CanActivateFn = (_route, _state) => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: _state.url } });
  }

  if (auth.isPlatformUser()) {
    return router.createUrlTree(['/platform']);
  }

  if (!auth.hasAnyRole(['ROLE_CLIENT'])) {
    return router.createUrlTree(['/items']);
  }

  return true;
};

/**
 * Guard exclusivo para ROLE_SUPERADMIN (Gestión de Planes SaaS).
 * Bloquea a ROLE_MODERATOR y usuarios comunes.
 */
export const superAdminOnlyGuard: CanActivateFn = (_route, _state) => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: _state.url } });
  }

  if (auth.isSuperAdmin()) {
    return true;
  }

  return router.createUrlTree(['/platform']);
};

