export type AccessLevel = 'HIDDEN' | 'READ' | 'WRITE';
export type PermissionPreset = 'HIDDEN' | 'READ' | 'WRITE' | 'CUSTOM';

export interface ModulePermission {
  module: string;
  access: AccessLevel;
  actions?: string[];
}

export interface ModuleActionDef {
  code: string;
  label: string;
  description: string;
}

export const MODULE_AVAILABLE_ACTIONS: Record<string, ModuleActionDef[]> = {
  ITEMS: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar listado y ficha técnica' },
    { code: 'CREATE', label: 'Crear', description: 'Dar de alta nuevos artículos' },
    { code: 'UPDATE', label: 'Editar', description: 'Modificar atributos y parámetros' },
    { code: 'DELETE', label: 'Eliminar', description: 'Dar de baja o desactivar artículos' },
    { code: 'CHANGE_STATUS', label: 'Cambiar estado', description: 'Activar o desactivar artículos' }
  ],
  BOM: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar fórmulas y lista de materiales' },
    { code: 'CREATE', label: 'Crear', description: 'Diseñar nueva estructura de producto' },
    { code: 'UPDATE', label: 'Editar', description: 'Modificar coeficientes y componentes' },
    { code: 'DELETE', label: 'Eliminar', description: 'Desactivar receta de fabricación' },
    { code: 'CHANGE_STATUS', label: 'Cambiar estado', description: 'Activar o desactivar versión' }
  ],
  MPS: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar el Plan Maestro de Producción' },
    { code: 'CREATE', label: 'Crear', description: 'Generar nuevo horizonte planificado' },
    { code: 'UPDATE', label: 'Editar', description: 'Ajustar cantidades de demanda' },
    { code: 'DELETE', label: 'Eliminar', description: 'Cerrar o eliminar planes' },
    { code: 'CHANGE_STATUS', label: 'Cambiar estado', description: 'Aprobar o transicionar estado' }
  ],
  MRP: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar corridas anteriores y sugerencias' },
    { code: 'EXECUTE', label: 'Ejecutar', description: 'Disparar explosión MRP y generar requerimientos' }
  ],
  INVENTORY: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar saldos de inventario y Kardex' },
    { code: 'CREATE_MOVEMENT', label: 'Registrar movimiento', description: 'Ingresos, salidas y transferencias' }
  ],
  CUSTOMER_ORDERS: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar pedidos recibidos y clientes' },
    { code: 'UPDATE_STATUS', label: 'Cambiar estado', description: 'Aprobar, producir, despachar o cancelar' }
  ],
  USERS: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar personal y roles' },
    { code: 'CREATE', label: 'Crear', description: 'Alta de colaboradores' },
    { code: 'UPDATE', label: 'Editar', description: 'Modificar datos o asignar rol' },
    { code: 'CHANGE_STATUS', label: 'Cambiar estado', description: 'Activar o suspender acceso' },
    { code: 'RESET_PASSWORD', label: 'Restablecer contraseña', description: 'Cambiar clave de acceso' }
  ],
  ORGANIZATION: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar datos del tenant y consumo' },
    { code: 'UPDATE', label: 'Editar', description: 'Modificar ajustes o solicitar plan' }
  ],
  SUPPLIERS: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar directorio' },
    { code: 'CREATE', label: 'Crear', description: 'Registrar nuevo proveedor' },
    { code: 'UPDATE', label: 'Editar', description: 'Actualizar contacto y condiciones' },
    { code: 'DELETE', label: 'Eliminar', description: 'Desactivar proveedor' }
  ],
  WAREHOUSES: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar depósitos' },
    { code: 'CREATE', label: 'Crear', description: 'Crear nuevo almacén' },
    { code: 'UPDATE', label: 'Editar', description: 'Modificar capacidad o ubicación' },
    { code: 'DELETE', label: 'Eliminar', description: 'Desactivar almacén' }
  ],
  BRANCHES: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar sedes de la empresa' },
    { code: 'CREATE', label: 'Crear', description: 'Registrar nueva sede' },
    { code: 'UPDATE', label: 'Editar', description: 'Modificar dirección o datos' },
    { code: 'DELETE', label: 'Eliminar', description: 'Desactivar sucursal' }
  ],
  DASHBOARD: [
    { code: 'VIEW', label: 'Ver', description: 'Acceso al tablero de control' }
  ],
  REPORTS: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar e imprimir informes' }
  ],
  AUDIT_LOGS: [
    { code: 'VIEW', label: 'Ver', description: 'Consultar la bitácora de auditoría' },
    { code: 'EXPORT', label: 'Exportar', description: 'Descargar bitácora en formato CSV' }
  ]
};

export interface RoleResponse {
  id: number;
  name: string;
  description: string;
  isSystem: boolean;
  userCount?: number;
}

export interface RolePermissionsResponse {
  roleId: number;
  roleCode: string;
  permissions: ModulePermission[];
}

export interface RoleCreateRequest {
  name: string;
  description?: string;
}

export interface RoleUpdateRequest {
  description?: string;
}

export interface RolePermissionsUpdateRequest {
  permissions: ModulePermission[];
}

export interface UserEffectivePermissions {
  userId?: number;
  username: string;
  roles: string[];
  permissions: ModulePermission[] | Record<string, AccessLevel>;
}

export const APP_MODULES: { code: string; label: string; description: string }[] = [
  { code: 'DASHBOARD', label: 'Dashboard', description: 'Tablero principal y métricas generales' },
  { code: 'ITEMS', label: 'Artículos', description: 'Gestión de productos, materias primas y componentes' },
  { code: 'SUPPLIERS', label: 'Proveedores', description: 'Directorio de proveedores y tiempos de entrega' },
  { code: 'WAREHOUSES', label: 'Almacenes', description: 'Almacenes y ubicaciones físicas de stock' },
  { code: 'BRANCHES', label: 'Sucursales', description: 'Gestión de sucursales operativas' },
  { code: 'BOM', label: 'Lista de Materiales', description: 'Estructuras de producto y fórmulas multinivel' },
  { code: 'MPS', label: 'Plan Maestro (MPS)', description: 'Programación maestra de producción' },
  { code: 'INVENTORY', label: 'Inventario y Kardex', description: 'Movimientos de stock, lotes y trazabilidad' },
  { code: 'MRP', label: 'Cálculo MRP', description: 'Explosión de necesidades de materiales' },
  { code: 'CUSTOMER_ORDERS', label: 'Pedidos de Clientes', description: 'Gestión interna de pedidos' },
  { code: 'USERS', label: 'Usuarios y Roles', description: 'Administración de usuarios y matriz de permisos' },
  { code: 'ORGANIZATION', label: 'Mi Organización', description: 'Datos del tenant, planes y configuración' },
  { code: 'AUDIT_LOGS', label: 'Bitácora de Auditoría', description: 'Registro inmutable de trazabilidad y accesos' },
  { code: 'REPORTS', label: 'Reportes', description: 'Informes de producción y gestión' },
];

/**
 * Deriva el preset correspondiente a una lista de acciones para un módulo dado:
 * - 'HIDDEN': ninguna acción seleccionada (o sin VIEW).
 * - 'READ': únicamente acción VIEW seleccionada.
 * - 'WRITE': todas las acciones soportadas por el módulo seleccionadas.
 * - 'CUSTOM': cualquier combinación que no coincide exactamente con READ ni WRITE.
 */
export function derivePermissionPreset(moduleCode: string, actions: string[]): PermissionPreset {
  const available = MODULE_AVAILABLE_ACTIONS[moduleCode] || [];
  const allCodes = available.map((a) => a.code);
  const acts = actions || [];

  if (acts.length === 0 || !acts.includes('VIEW')) {
    return 'HIDDEN';
  }
  if (allCodes.length > 1 && acts.length === 1 && acts[0] === 'VIEW') {
    return 'READ';
  }
  if (allCodes.length > 0 && allCodes.every((a) => acts.includes(a)) && acts.length === allCodes.length) {
    return 'WRITE';
  }
  return 'CUSTOM';
}

/**
 * Retorna la lista de acciones predeterminada según el preset seleccionado:
 * - 'HIDDEN': []
 * - 'READ': ['VIEW']
 * - 'WRITE': todas las acciones disponibles para el módulo
 * - 'CUSTOM': conserva las actuales o inicializa con ['VIEW']
 */
export function getActionsForPreset(
  moduleCode: string,
  preset: PermissionPreset,
  currentActions: string[] = []
): string[] {
  const available = MODULE_AVAILABLE_ACTIONS[moduleCode] || [];
  const allCodes = available.map((a) => a.code);

  if (preset === 'HIDDEN') {
    return [];
  }
  if (preset === 'READ') {
    return ['VIEW'];
  }
  if (preset === 'WRITE') {
    return [...allCodes];
  }
  // CUSTOM
  if (!currentActions || currentActions.length === 0) {
    return ['VIEW'];
  }
  return [...currentActions];
}

/**
 * Conmuta (toggle) una acción individual garantizando que si se marca
 * una acción mutadora se auto-incluya 'VIEW'.
 */
export function togglePermissionAction(
  moduleCode: string,
  actionCode: string,
  currentActions: string[]
): string[] {
  const acts = new Set(currentActions || []);
  if (acts.has(actionCode)) {
    acts.delete(actionCode);
  } else {
    acts.add(actionCode);
    if (!acts.has('VIEW')) {
      acts.add('VIEW');
    }
  }
  return Array.from(acts);
}
