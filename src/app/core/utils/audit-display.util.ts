import { AuditLogEntry } from '../../models/audit-log.models';

export const MODULE_TRANSLATIONS: Record<string, string> = {
  ITEMS: 'Artículos',
  SUPPLIERS: 'Proveedores',
  BOM: 'Lista de Materiales',
  MPS: 'Plan de Producción',
  INVENTORY: 'Inventario',
  MRP: 'Plan MRP',
  CUSTOMER_ORDERS: 'Pedidos de Clientes',
  BRANCHES: 'Sucursales',
  WAREHOUSES: 'Almacenes',
  USERS: 'Usuarios internos',
  ROLES: 'Roles y Permisos',
  PERMISSIONS: 'Permisos',
  ORGANIZATION: 'Configuración de Empresa',
  TENANTS: 'Empresas y Tiendas',
  STORE: 'Tienda',
  AUDIT_LOGS: 'Bitácora de Auditoría',
  AUTH: 'Autenticación',
  BACKUP: 'Respaldos',
  MODERATION: 'Moderación',
  SUBSCRIPTIONS: 'Suscripciones',
  PLANS: 'Suscripciones',
  SECURITY: 'Seguridad',
  UOM: 'Unidades de Medida',
};

export const ACTION_TRANSLATIONS: Record<string, string> = {
  LOGIN: 'Inicio de sesión',
  LOGIN_FAILED: 'Inicio de sesión fallido',
  LOGIN_SUCCESS: 'Inicio de sesión exitoso',
  LOGIN_BLOCKED: 'Acceso bloqueado',
  LOGOUT: 'Cierre de sesión',
  CREATE: 'Creación',
  UPDATE: 'Edición',
  DELETE: 'Eliminación',
  STATUS_TOGGLE: 'Cambio de estado',
  STATUS_CHANGE: 'Cambio de estado',
  USER_REGISTERED: 'Registro de usuario',
  ORGANIZATION_CREATED: 'Creación de tienda',
  ORGANIZATION_SELECTED: 'Selección de tienda',
  ORGANIZATION_SWITCHED: 'Cambio de tienda',
  TENANT_BACKUP_CREATED: 'Respaldo de tienda creado',
  TENANT_BACKUP_DOWNLOADED: 'Respaldo de tienda descargado',
  TENANT_RESTORE_COMPLETED: 'Restauración de tienda completada',
  TENANT_RESTORE_FAILED: 'Fallo en restauración de tienda',
  PERMISSIONS_UPDATED: 'Permisos actualizados',
  MRP_CALCULATE: 'Cálculo MRP',
  SUBSCRIPTION_CREATED: 'Suscripción contratada',
  SUBSCRIPTION_RENEWED: 'Suscripción renovada',
  SUBSCRIPTION_EXPIRED: 'Suscripción expirada',
  PLAN_CHANGED: 'Cambio de suscripción',
  PLAN_UPGRADED: 'Mejora de suscripción',
  PLAN_DOWNGRADED: 'Reducción de suscripción',
  FREE_PLAN_ACTIVATED: 'Plan Gratuito activado',
  PLAN_COMPLIANCE_RESTRICTED: 'Restringido por límites',
  PLAN_COMPLIANCE_RESTORED: 'Cumplimiento restablecido',
  CUSTOM_ROLES_FEATURE_DISABLED: 'Roles personalizados deshabilitados',
  CUSTOM_ROLE_ASSIGNMENT_REMEDIATED: 'Asignación de rol regularizada',
  CUSTOM_ROLES_FEATURE_ENABLED: 'Roles personalizados habilitados',
  PLAN_CREATED: 'Plan creado',
  PLAN_UPDATED: 'Plan actualizado',
  PLAN_DISABLED: 'Plan desactivado',
  PLAN_ENABLED: 'Plan activado',
  PLAN_FEATURES_UPDATED: 'Módulos de plan actualizados',
  PLAN_LIMITS_UPDATED: 'Límites de plan actualizados',
  PLAN_PRICE_CREATED: 'Opción de precio creada',
  PLAN_PRICE_UPDATED: 'Opción de precio actualizada',
  PLAN_PRICE_DISABLED: 'Opción de precio desactivada',
  PASSWORD_RESET: 'Contraseña restablecida',
  SETTINGS_UPDATE: 'Configuración actualizada',
  UOM_CREATED: 'Unidad de medida creada',
  UOM_UPDATED: 'Unidad de medida actualizada',
  ACCESS_DENIED: 'Acceso denegado',
  BACKUP_EXPORT: 'Respaldo exportado',
  BACKUP_CREATED: 'Respaldo generado',
  MRP_SIMULATION_EXECUTED: 'Simulación MRP ejecutada',
  MRP_CALCULATION_EXECUTED: 'Cálculo MRP ejecutado',
  INVENTORY_MOVEMENT_CREATED: 'Movimiento de inventario',
  WAREHOUSE_CREATED: 'Almacén creado',
  WAREHOUSE_UPDATED: 'Almacén actualizado',
  WAREHOUSE_DELETED: 'Almacén eliminado',
  MPS_CREATED: 'Plan MPS creado',
  MPS_UPDATED: 'Plan MPS actualizado',
  BOM_CREATED: 'Lista de materiales creada',
  BOM_UPDATED: 'Lista de materiales actualizada',
  ITEM_CREATED: 'Artículo creado',
  ITEM_UPDATED: 'Artículo actualizado',
  ITEM_DELETED: 'Artículo eliminado',
  ITEM_STATUS_TOGGLED: 'Estado de artículo cambiado',
  BRANCH_CREATED: 'Sucursal creada',
  BRANCH_UPDATED: 'Sucursal actualizada',
  BRANCH_DELETED: 'Sucursal eliminada',
  SUPPLIER_CREATED: 'Proveedor creado',
  SUPPLIER_UPDATED: 'Proveedor actualizado',
  SUPPLIER_DELETED: 'Proveedor eliminado',
  CUSTOMER_ORDER_CREATED: 'Pedido de cliente creado',
  CUSTOMER_ORDER_UPDATED: 'Pedido de cliente actualizado',
  CUSTOMER_ORDER_STATUS_CHANGED: 'Estado de pedido cambiado',
  USER_CREATED: 'Usuario creado',
  USER_UPDATED: 'Usuario actualizado',
  USER_STATUS_TOGGLED: 'Estado de usuario cambiado',
  ROLE_CREATED: 'Rol personalizado creado',
  ROLE_UPDATED: 'Rol personalizado actualizado',
  ROLE_DELETED: 'Rol personalizado eliminado',
  PREFERENCES_UPDATED: 'Preferencias visuales actualizadas',
  ORGANIZATION_UPDATED: 'Datos de empresa actualizados',
};

export const RESULT_TRANSLATIONS: Record<string, string> = {
  SUCCESS: 'Exitoso',
  FAILED: 'Fallido',
  BLOCKED: 'Bloqueado',
  DENIED: 'Denegado',
};

export const FIELD_TRANSLATIONS: Record<string, string> = {
  name: 'Nombre',
  code: 'Código',
  description: 'Descripción',
  isActive: 'Estado activo',
  safetyStock: 'Stock de seguridad',
  reorderPoint: 'Punto de reorden',
  leadTimeDays: 'Tiempo de entrega (días)',
  unitPrice: 'Precio unitario',
  currentPrice: 'Precio actual',
  standardCost: 'Costo estándar',
  itemType: 'Tipo de artículo',
  unitOfMeasure: 'Unidad de medida',
  legalName: 'Razón social',
  tradeName: 'Nombre comercial',
  nit: 'NIT / Identificación fiscal',
  currency: 'Moneda',
  timezone: 'Zona horaria',
  dateFormat: 'Formato de fecha',
  planCode: 'Código de plan',
  maxBranches: 'Límite de sucursales',
  maxWarehouses: 'Límite de almacenes',
  maxProducts: 'Límite de artículos',
  maxInternalUsers: 'Límite de usuarios internos',
  maxSuppliers: 'Límite de proveedores',
  complianceStatus: 'Estado de cumplimiento',
  enabledFeatures: 'Módulos habilitados',
  billingPeriodUnit: 'Unidad de facturación',
  billingPeriodQuantity: 'Duración del período',
  price: 'Precio',
  symbol: 'Símbolo',
  status: 'Estado',
  notes: 'Notas',
  version: 'Versión',
  quantity: 'Cantidad',
};

export interface FormattedDiffEntry {
  field: string;
  label: string;
  before: string;
  after: string;
}

export interface CreatedSummaryEntry {
  field: string;
  label: string;
  value: string;
}

export function translateModule(code?: string | null): string {
  if (!code) return '-';
  return MODULE_TRANSLATIONS[code.toUpperCase()] || code;
}

export function translateAction(code?: string | null): string {
  if (!code) return '-';
  return ACTION_TRANSLATIONS[code.toUpperCase()] || code;
}

export function translateResult(code?: string | null): string {
  if (!code) return '-';
  return RESULT_TRANSLATIONS[code.toUpperCase()] || code;
}

export function translateField(fieldName: string): string {
  return FIELD_TRANSLATIONS[fieldName] || fieldName;
}

export function formatEntityAffected(log: AuditLogEntry): string {
  if (log.entityDisplayName) {
    return log.entityDisplayName;
  }
  const code = log.entityCode ? ` [${log.entityCode}]` : '';
  const type = translateModule(log.entityType) || log.entityType || '';
  const id = log.entityId ? ` #${log.entityId}` : '';
  const res = `${type}${code}${id}`.trim();
  return res.length > 0 ? res : '-';
}

function parseJsonSafe(val: any): Record<string, any> | null {
  if (!val) return null;
  if (typeof val === 'object' && !Array.isArray(val)) return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

function valueToString(val: any): string {
  if (val === null || val === undefined) return '(vacío)';
  if (typeof val === 'boolean') return val ? 'Activo / Sí' : 'Inactivo / No';
  if (typeof val === 'object') {
    if (Array.isArray(val)) return val.join(', ');
    return JSON.stringify(val);
  }
  return String(val);
}

export function isCreateAction(log?: AuditLogEntry | null): boolean {
  if (!log) return false;
  const action = (log.action || '').toUpperCase();
  if (action === 'CREATE' || action.endsWith('_CREATED') || action.includes('REGISTER') || action.includes('SIGNUP')) {
    return true;
  }
  const bState = parseJsonSafe(log.beforeState);
  const aState = parseJsonSafe(log.afterState);
  return (!bState || Object.keys(bState).length === 0) && !!aState;
}

export function getSemanticDescription(log: AuditLogEntry): string {
  if (log.semanticDescription && log.semanticDescription.trim().length > 0) {
    return log.semanticDescription;
  }

  const actor = log.actorFullName || log.usernameSnapshot || 'El usuario';
  const entityName = log.entityDisplayName ? `«${log.entityDisplayName}»` : (log.entityCode ? `[${log.entityCode}]` : 'el registro');
  const action = (log.action || '').toUpperCase();

  switch (action) {
    case 'CREATE':
    case 'ITEM_CREATED':
      return `${actor} creó el artículo ${entityName}.`;
    case 'UPDATE':
    case 'ITEM_UPDATED':
      return `${actor} actualizó el artículo ${entityName}.`;
    case 'STATUS_CHANGE':
    case 'STATUS_TOGGLE':
    case 'ITEM_STATUS_CHANGED':
      return `${actor} cambió el estado de ${entityName}.`;
    case 'BOM_CREATED':
      return `${actor} creó la receta ${entityName}.`;
    case 'BOM_UPDATED':
      return `${actor} actualizó la receta ${entityName}.`;
    case 'MPS_CREATED':
      return `${actor} creó el plan maestro ${entityName}.`;
    case 'ORGANIZATION_CREATED':
      return `${actor} creó la tienda ${entityName}.`;
    case 'ORGANIZATION_SELECTED':
      return `${actor} seleccionó la tienda ${entityName} para operar.`;
    case 'ORGANIZATION_SWITCHED':
      return `${actor} cambió su tienda activa a ${entityName}.`;
    case 'USER_REGISTERED':
      return `Se registró la cuenta de usuario ${entityName}.`;
    case 'TENANT_BACKUP_CREATED':
      return `${actor} generó una copia de seguridad de la tienda ${entityName}.`;
    case 'TENANT_RESTORE_COMPLETED':
      return `${actor} restauró los datos de la tienda ${entityName}.`;
    case 'PERMISSIONS_UPDATED':
      return `${actor} actualizó los permisos de ${entityName}.`;
    case 'SUBSCRIPTION_RENEWED':
      return `Renovó la suscripción de ${entityName}.`;
    case 'LOGIN':
    case 'LOGIN_SUCCESS':
      return `${actor} inició sesión en el sistema.`;
    case 'LOGIN_FAILED':
      return `Intento de acceso fallido para el usuario ${log.usernameSnapshot}.`;
    case 'LOGIN_BLOCKED':
      return `Acceso bloqueado temporalmente para el usuario ${log.usernameSnapshot}.`;
    default:
      return `${actor} ejecutó la acción ${translateAction(log.action)} en ${translateModule(log.module)}.`;
  }
}

export function extractCreatedSummary(log?: AuditLogEntry | null): CreatedSummaryEntry[] {
  if (!log) return [];
  const entries: CreatedSummaryEntry[] = [];
  const state = parseJsonSafe(log.afterState);

  if (state) {
    const priorityFields = ['code', 'name', 'itemType', 'unitOfMeasure', 'safetyStock', 'leadTimeDays', 'currentPrice', 'isActive', 'status'];
    for (const key of priorityFields) {
      if (key in state && state[key] !== undefined && state[key] !== null) {
        entries.push({
          field: key,
          label: translateField(key),
          value: valueToString(state[key]),
        });
      }
    }
  }

  return entries;
}

export function extractDiffEntries(log?: AuditLogEntry | null): FormattedDiffEntry[] {
  if (!log) return [];

  // En creación no corresponde mostrar tabla antes/después
  if (isCreateAction(log)) {
    return [];
  }

  const entries: FormattedDiffEntry[] = [];
  const changedFieldsObj = parseJsonSafe(log.changedFields);
  const beforeStateObj = parseJsonSafe(log.beforeState);
  const afterStateObj = parseJsonSafe(log.afterState);

  // 1. Si changedFields existe como objeto parseado
  if (changedFieldsObj) {
    for (const [key, val] of Object.entries(changedFieldsObj)) {
      if (key === 'id' || key === 'uuid' || key === 'passwordHash' || key === 'createdAt' || key === 'updatedAt') {
        continue;
      }
      if (val && typeof val === 'object' && ('from' in val || 'to' in val || 'oldValue' in val || 'newValue' in val)) {
        const fromVal = 'from' in val ? (val as any).from : (val as any).oldValue;
        const toVal = 'to' in val ? (val as any).to : (val as any).newValue;
        entries.push({
          field: key,
          label: translateField(key),
          before: valueToString(fromVal),
          after: valueToString(toVal),
        });
      } else {
        entries.push({
          field: key,
          label: translateField(key),
          before: '-',
          after: valueToString(val),
        });
      }
    }
  }

  // 2. Si no hay changedFields pero beforeState y afterState existen
  if (entries.length === 0 && (beforeStateObj || afterStateObj)) {
    const bState = beforeStateObj || {};
    const aState = afterStateObj || {};
    const allKeys = new Set([...Object.keys(bState), ...Object.keys(aState)]);

    for (const key of allKeys) {
      if (key === 'id' || key === 'uuid' || key === 'passwordHash' || key === 'createdAt' || key === 'updatedAt') {
        continue;
      }
      const bVal = bState[key];
      const aVal = aState[key];

      if (JSON.stringify(bVal) !== JSON.stringify(aVal)) {
        entries.push({
          field: key,
          label: translateField(key),
          before: valueToString(bVal),
          after: valueToString(aVal),
        });
      }
    }
  }

  return entries;
}
