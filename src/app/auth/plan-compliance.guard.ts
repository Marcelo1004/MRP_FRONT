import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { PlanEntitlementService } from '../core/services/plan-entitlement.service';

/**
 * Rutas permitidas para ROLE_ADMIN durante regularización para reducir excesos o cambiar plan.
 */
const ALLOWED_ADMIN_REGULARIZATION_PATHS = [
  'regularizacion',
  'organization',
  'mi-organizacion',
  'items',
  'suppliers',
  'branches',
  'warehouses',
  'users',
  'roles',
];

/**
 * Guard que controla el acceso de acuerdo al compliance del plan comercial.
 */
export const planComplianceGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const entitlements = inject(PlanEntitlementService);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    return true;
  }

  // Usuarios de plataforma (SUPERADMIN, MODERATOR) nunca son restringidos por planes tenant
  if (auth.isPlatformUser()) {
    return true;
  }

  // Cliente marketplace global (aún sin compras / sin organización asignada) puede navegar libremente /cliente/*
  if (auth.hasAnyRole(['ROLE_CLIENT']) && !auth.currentUser()?.organizationId) {
    return true;
  }

  const isRestricted = entitlements.complianceStatus() === 'RESTRICTED_BY_PLAN_LIMITS';
  const urlPath = state.url.split('?')[0].replace(/^\//, '');

  if (isRestricted) {
    // Si es cliente o staff no-admin, bloqueo total hacia la pantalla de servicio restringido
    if (auth.hasAnyRole(['ROLE_CLIENT']) || !auth.isAdmin()) {
      if (urlPath === 'servicio-restringido') {
        return true;
      }
      return router.createUrlTree(['/servicio-restringido']);
    }

    // Si es ROLE_ADMIN:
    if (urlPath === 'regularizacion') {
      return true;
    }

    const isAllowedRemediation = ALLOWED_ADMIN_REGULARIZATION_PATHS.some(allowed => urlPath.startsWith(allowed));
    if (isAllowedRemediation) {
      return true;
    }

    // Rutas operativas bloqueadas para Admin (MRP, MPS, BOM, INVENTORY, CUSTOMER_ORDERS, etc.)
    return router.createUrlTree(['/regularizacion']);
  } else {
    // Si la organización está COMPLIANT, no tiene sentido quedarse en servicio-restringido o regularización
    if (urlPath === 'servicio-restringido' || urlPath === 'regularizacion') {
      if (auth.hasAnyRole(['ROLE_CLIENT'])) {
        return router.createUrlTree(['/cliente/pedidos']);
      }
      return router.createUrlTree(['/items']);
    }
  }

  return true;
};
