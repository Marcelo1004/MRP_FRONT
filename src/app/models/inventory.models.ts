// ── Inventory DTOs ────────────────────────────────────────────────
export interface Warehouse {
  id: number;
  uuid: string;
  code: string;
  name: string;
  address: string | null;
  location?: string | null;
  isActive: boolean;
  active?: boolean;
  /** Sucursal asociada. */
  branch?: WarehouseBranchInfo | null;
}

export interface WarehouseBranchInfo {
  id: number;
  code: string;
  name: string;
}

/** branchId obligatorio. NO incluye organizationId. */
export interface WarehouseRequest {
  code: string;
  name: string;
  address: string;
  branchId: number;
}

export interface InventoryStock {
  id: number;
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  itemId: number;
  itemCode: string;
  itemName: string;
  itemUom: string;
  physicalStock: number;
  allocatedStock: number;
  availableStock: number;
  quantityOnHand?: number;
  safetyStock?: number;
  isLowStock?: boolean;
  stockStatus?: 'OUT_OF_STOCK' | 'CRITICAL' | 'OK' | string;
  updatedAt: string;
}

export type MovementType =
  | 'PURCHASE_RECEIPT'
  | 'PRODUCTION_CONSUMPTION'
  | 'PRODUCTION_OUTPUT'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT'
  | 'INVENTORY_ADJUSTMENT_POSITIVE'
  | 'INVENTORY_ADJUSTMENT_NEGATIVE'
  | 'SCRAP_DISPOSAL';

export interface InventoryMovement {
  id: number;
  uuid: string;
  warehouseId: number;
  warehouseName: string;
  itemId: number;
  itemCode: string;
  itemName: string;
  movementType: MovementType;
  quantity: number;
  previousStock?: number;
  newStock?: number;
  quantityBefore?: number;
  quantityAfter?: number;
  reference?: string | null;
  referenceDocument?: string | null;
  reason?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface MovementRequest {
  warehouseId: number;
  itemId: number;
  batchId?: number | null;
  movementType: MovementType;
  quantity: number;
  reason: string;
  referenceDocument?: string;
}

export const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  PURCHASE_RECEIPT:               'Recepción de Compra',
  PRODUCTION_CONSUMPTION:         'Consumo de Producción',
  PRODUCTION_OUTPUT:              'Entrada por Producción',
  TRANSFER_IN:                    'Transferencia Entrada',
  TRANSFER_OUT:                   'Transferencia Salida',
  INVENTORY_ADJUSTMENT_POSITIVE:  'Ajuste Positivo (+)',
  INVENTORY_ADJUSTMENT_NEGATIVE:  'Ajuste Negativo (-)',
  SCRAP_DISPOSAL:                 'Desecho / Merma',
};

export const MOVEMENT_TYPE_COLORS: Record<MovementType, string> = {
  PURCHASE_RECEIPT:               'bg-emerald-50 text-emerald-700 border-emerald-200',
  PRODUCTION_CONSUMPTION:         'bg-amber-50 text-amber-700 border-amber-200',
  PRODUCTION_OUTPUT:              'bg-sky-50 text-sky-700 border-sky-200',
  TRANSFER_IN:                    'bg-blue-50 text-blue-700 border-blue-200',
  TRANSFER_OUT:                   'bg-indigo-50 text-indigo-700 border-indigo-200',
  INVENTORY_ADJUSTMENT_POSITIVE:  'bg-teal-50 text-teal-700 border-teal-200',
  INVENTORY_ADJUSTMENT_NEGATIVE:  'bg-rose-50 text-rose-700 border-rose-200',
  SCRAP_DISPOSAL:                 'bg-red-50 text-red-700 border-red-200',
};
