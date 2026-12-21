import { Routes } from '@angular/router';
import { authGuard, adminStaffGuard, clientGuard, platformGuard, superAdminOnlyGuard } from './auth/auth.guard';
import { adminGuard } from './auth/admin.guard';
import { permissionGuard } from './auth/permission.guard';
import { planComplianceGuard } from './auth/plan-compliance.guard';

export const routes: Routes = [
  // ── Zona Pública (Landing, Planes, Registro, Directorio, Catálogo) ──────────
  {
    path: '',
    loadComponent: () =>
      import('./layout/public-layout/public-layout.component').then(m => m.PublicLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/public/home/home.component').then(m => m.HomeComponent),
      },
      {
        path: 'planes',
        loadComponent: () =>
          import('./features/public/plans/plans.component').then(m => m.PlansComponent),
      },
      {
        path: 'registro-negocio',
        loadComponent: () =>
          import('./features/auth/register/register.component').then(m => m.RegisterComponent),
      },
      {
        path: 'cliente/registro',
        loadComponent: () =>
          import('./features/client/client-register.component').then(m => m.ClientRegisterComponent),
      },
      {
        path: 'registro-cliente',
        redirectTo: 'cliente/registro',
        pathMatch: 'full',
      },
      {
        path: 'negocios',
        loadComponent: () =>
          import('./features/public/directory/business-directory.component').then(m => m.BusinessDirectoryComponent),
      },
      {
        path: 'negocios/:organizationCode',
        loadComponent: () =>
          import('./features/public/catalog/business-catalog.component').then(m => m.BusinessCatalogComponent),
      },
      {
        path: 'negocios/:organizationCode/productos',
        redirectTo: 'negocios/:organizationCode',
        pathMatch: 'full',
      },
    ],
  },

  // ── Autenticación ──────────────────────────────────────────────────────────
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register.component').then(m => m.RegisterComponent),
  },
  {
    path: 'signup',
    redirectTo: 'register',
    pathMatch: 'full',
  },
  {
    path: 'auth/login',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'auth',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'servicio-restringido',
    loadComponent: () =>
      import('./features/auth/restricted-service/restricted-service.component').then(m => m.RestrictedServiceComponent),
    canActivate: [authGuard],
  },

  // ── Zona Cliente Web ────────────────────────────────────────────────────────
  {
    path: 'cliente',
    loadComponent: () =>
      import('./features/client/client-shell.component').then(m => m.ClientShellComponent),
    canActivate: [clientGuard, planComplianceGuard],
    children: [
      {
        path: '',
        redirectTo: 'pedidos',
        pathMatch: 'full',
      },
      {
        path: 'carrito',
        loadComponent: () =>
          import('./features/client/client-cart.component').then(m => m.ClientCartComponent),
      },
      {
        path: 'pedidos',
        loadComponent: () =>
          import('./features/client/client-orders.component').then(m => m.ClientOrdersComponent),
      },
      {
        path: 'pedidos/:id',
        loadComponent: () =>
          import('./features/client/client-order-detail.component').then(m => m.ClientOrderDetailComponent),
      },
      {
        path: 'perfil',
        loadComponent: () =>
          import('./features/client/client-profile.component').then(m => m.ClientProfileComponent),
      },
    ],
  },

  // ── Zona Privada (Panel Operativo Interno - Layout con Sidebar) ────────────
  {
    path: '',
    loadComponent: () =>
      import('./layout/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    canActivate: [adminStaffGuard, planComplianceGuard],
    children: [
      {
        path: 'regularizacion',
        loadComponent: () =>
          import('./features/organization/regularization/regularization.component').then(m => m.RegularizationComponent),
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
      },
      {
        path: 'items',
        canActivate: [permissionGuard('ITEMS')],
        loadComponent: () =>
          import('./features/items/items-shell.component').then(m => m.ItemsShellComponent),
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/items/items-list/items-list.component').then(m => m.ItemsListComponent),
          },
        ],
      },
      {
        path: 'suppliers',
        canActivate: [permissionGuard('SUPPLIERS')],
        loadComponent: () =>
          import('./features/suppliers/suppliers-shell.component').then(m => m.SuppliersShellComponent),
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/suppliers/suppliers-list/suppliers-list.component').then(m => m.SuppliersListComponent),
          },
        ],
      },
      {
        path: 'bom',
        canActivate: [permissionGuard('BOM')],
        loadComponent: () =>
          import('./features/bom/bom-shell.component').then(m => m.BomShellComponent),
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/bom/bom-list/bom-list.component').then(m => m.BomListComponent),
          },
        ],
      },
      {
        path: 'boms',
        redirectTo: 'bom',
        pathMatch: 'full',
      },
      {
        path: 'mps',
        canActivate: [permissionGuard('MPS')],
        loadComponent: () =>
          import('./features/mps/mps-shell.component').then(m => m.MpsShellComponent),
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/mps/mps-list/mps-list.component').then(m => m.MpsListComponent),
          },
        ],
      },
      {
        path: 'inventory',
        canActivate: [permissionGuard('INVENTORY')],
        loadComponent: () =>
          import('./features/inventory/inventory-shell.component').then(m => m.InventoryShellComponent),
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/inventory/inventory-stock/inventory-stock.component').then(m => m.InventoryStockComponent),
          },
        ],
      },
      {
        path: 'warehouses',
        redirectTo: 'branches',
        pathMatch: 'full',
      },
      {
        path: 'mrp',
        canActivate: [permissionGuard('MRP')],
        loadComponent: () =>
          import('./features/mrp/mrp-shell.component').then(m => m.MrpShellComponent),
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/mrp/mrp-list/mrp-list.component').then(m => m.MrpListComponent),
          },
        ],
      },
      {
        path: 'customer-orders',
        canActivate: [permissionGuard('CUSTOMER_ORDERS')],
        loadComponent: () =>
          import('./features/customer-orders/customer-orders-shell.component').then(m => m.CustomerOrdersShellComponent),
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/customer-orders/customer-orders-list/customer-orders-list.component').then(m => m.CustomerOrdersListComponent),
          },
        ],
      },
      {
        path: 'purchase-orders',
        canActivate: [permissionGuard('PURCHASE_ORDERS')],
        loadComponent: () =>
          import('./features/purchase-orders/purchase-orders-list/purchase-orders-list.component').then(m => m.PurchaseOrdersListComponent),
      },
      {
        path: 'work-orders',
        canActivate: [permissionGuard('WORK_ORDERS')],
        loadComponent: () =>
          import('./features/work-orders/work-orders-list/work-orders-list.component').then(m => m.WorkOrdersListComponent),
      },
      {
        path: 'batches',
        canActivate: [permissionGuard('BATCHES')],
        loadComponent: () =>
          import('./features/batches/batches-list/batches-list.component').then(m => m.BatchesListComponent),
      },
      {
        path: 'users',
        canActivate: [permissionGuard('USERS'), adminGuard],
        loadComponent: () =>
          import('./features/users/users-shell.component').then(m => m.UsersShellComponent),
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/users/users-list/users-list.component').then(m => m.UsersListComponent),
          },
        ],
      },
      {
        path: 'roles',
        canActivate: [permissionGuard('USERS'), adminGuard],
        loadComponent: () =>
          import('./features/roles/roles-matrix.component').then(m => m.RolesMatrixComponent),
      },
      {
        path: 'branches',
        canActivate: [permissionGuard('BRANCHES')],
        loadComponent: () =>
          import('./features/branches/branches-list/branches-list.component').then(m => m.BranchesListComponent),
      },
      {
        path: 'organization',
        canActivate: [permissionGuard('ORGANIZATION')],
        loadComponent: () =>
          import('./features/organization/organization-overview/organization-overview.component').then(m => m.OrganizationOverviewComponent),
      },
      {
        path: 'mi-organizacion',
        redirectTo: 'organization',
        pathMatch: 'full',
      },
      {
        path: 'audit-logs',
        canActivate: [permissionGuard('AUDIT_LOGS')],
        loadComponent: () =>
          import('./features/audit-logs/audit-logs.component').then(m => m.AuditLogsComponent),
      },
      {
        path: 'bitacora',
        redirectTo: 'audit-logs',
        pathMatch: 'full',
      },
      {
        path: 'backups',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/tenant-backups/tenant-backups.component').then(m => m.TenantBackupsComponent),
      },
      {
        path: 'respaldos',
        redirectTo: 'backups',
        pathMatch: 'full',
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/users/profile/profile.component').then(m => m.ProfileComponent),
      },
      {
        path: 'mi-perfil',
        redirectTo: 'profile',
        pathMatch: 'full',
      },
      {
        path: 'settings/appearance',
        loadComponent: () =>
          import('./features/settings/appearance/appearance-settings.component').then(m => m.AppearanceSettingsComponent),
      },
      {
        path: 'apariencia',
        redirectTo: 'settings/appearance',
        pathMatch: 'full',
      },
      {
        path: 'reports',
        canActivate: [permissionGuard('REPORTS')],
        loadComponent: () =>
          import('./features/reports/reports.component').then(m => m.ReportsComponent),
      },
      {
        path: 'reportes',
        redirectTo: 'reports',
        pathMatch: 'full',
      },
      {
        path: 'analytics',
        canActivate: [permissionGuard('REPORTS')],
        loadComponent: () =>
          import('./features/analytics/analytics-shell.component').then(m => m.AnalyticsShellComponent),
      },
      {
        path: 'analitica',
        redirectTo: 'analytics',
        pathMatch: 'full',
      },
    ],
  },

  // ── Zona Plataforma (Panel Administrativo y Moderación SaaS) ─────────────
  {
    path: 'platform',
    loadComponent: () =>
      import('./features/platform/platform-shell.component').then(m => m.PlatformShellComponent),
    canActivate: [platformGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/platform/platform-dashboard.component').then(m => m.PlatformDashboardComponent),
      },
      {
        path: 'organizations/:id',
        loadComponent: () =>
          import('./features/platform/platform-tenant-detail.component').then(m => m.PlatformTenantDetailComponent),
      },
      {
        path: 'plans',
        canActivate: [superAdminOnlyGuard],
        loadComponent: () =>
          import('./features/platform/platform-plans.component').then(m => m.PlatformPlansComponent),
      },
      {
        path: 'push-notifications',
        canActivate: [superAdminOnlyGuard],
        loadComponent: () =>
          import('./features/platform/platform-push-notifications.component').then(m => m.PlatformPushNotificationsComponent),
      },
      {
        path: 'audit-logs',
        loadComponent: () =>
          import('./features/platform/platform-audit-logs.component').then(m => m.PlatformAuditLogsComponent),
      },
      {
        path: 'backups',
        loadComponent: () =>
          import('./features/platform/platform-backups.component').then(m => m.PlatformBackupsComponent),
      },
    ],
  },
  {
    path: 'plataforma',
    redirectTo: 'platform',
    pathMatch: 'prefix',
  },

  // ── Fallback ────────────────────────────────────────────────────────────────
  { path: '**', redirectTo: '' },
];
