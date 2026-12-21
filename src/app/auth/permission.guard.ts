import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';
import { map, catchError } from 'rxjs/operators';
import { Observable, of } from 'rxjs';

/**
 * Guard para proteger rutas operacionales tenant según la matriz dinámica de permisos.
 * Requiere nivel de acceso READ o WRITE (bloquea HIDDEN).
 * Bloquea de inmediato a ROLE_SUPERADMIN redirigiéndolo a la plataforma (/negocios).
 */
export const permissionGuard = (module: string): CanActivateFn => {
  return (_route, _state): boolean | UrlTree | Observable<boolean | UrlTree> => {
    const auth   = inject(AuthService);
    const router = inject(Router);

    if (!auth.isLoggedIn()) {
      return router.createUrlTree(['/login'], { queryParams: { returnUrl: _state.url } });
    }

    // ROLE_SUPERADMIN y ROLE_MODERATOR: operan exclusivamente en plataforma (/platform), nunca acceden a módulos tenant
    if (auth.isPlatformUser()) {
      return router.createUrlTree(['/platform']);
    }

    // ROLE_CLIENT: redirigir a su portal
    if (auth.hasAnyRole(['ROLE_CLIENT'])) {
      return router.createUrlTree(['/cliente/pedidos']);
    }

    // Si los permisos ya están disponibles en memoria
    const perms = auth.permissions();
    if (perms && Object.keys(perms).length > 0) {
      if (auth.canRead(module)) {
        return true;
      }
      return resolveSafeTenantRedirect(auth, router);
    }

    // Si aún no se han resuelto los permisos efectivos (recarga directa o primer arranque)
    return auth.loadEffectivePermissions().pipe(
      map(() => {
        if (auth.canRead(module)) {
          return true;
        }
        return resolveSafeTenantRedirect(auth, router);
      }),
      catchError(() => of(resolveSafeTenantRedirect(auth, router)))
    );
  };
};

/**
 * Resuelve una redirección segura para usuarios tenant sin permiso en la ruta solicitada.
 * Busca el primer módulo con acceso READ para evitar bucles de redirección.
 */
function resolveSafeTenantRedirect(auth: AuthService, router: Router): UrlTree {
  const candidateModules: Array<{ module: string; route: string }> = [
    { module: 'ITEMS', route: '/items' },
    { module: 'INVENTORY', route: '/inventory' },
    { module: 'MPS', route: '/mps' },
    { module: 'BOM', route: '/bom' },
    { module: 'MRP', route: '/mrp' },
    { module: 'SUPPLIERS', route: '/suppliers' },
    { module: 'BRANCHES', route: '/branches' },
    { module: 'CUSTOMER_ORDERS', route: '/customer-orders' },
    { module: 'USERS', route: '/users' },
    { module: 'ORGANIZATION', route: '/organization' },
  ];

  for (const candidate of candidateModules) {
    if (auth.canRead(candidate.module)) {
      return router.createUrlTree([candidate.route]);
    }
  }

  // Fallback seguro dentro del entorno privado para evitar caer en la raíz pública ('/')
  return router.createUrlTree(['/profile']);
}
