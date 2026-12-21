export type BatchStatus = 'ACTIVE' | 'EXHAUSTED' | 'EXPIRED' | 'QUARANTINE';

export interface BatchDetailDTO {
  id: number;
  itemId: number;
  itemCode: string;
  itemName: string;
  uom: string;
  quantityReceived: number;
  quantityAvailable: number;
  unitCost: number;
  expirationDate?: string | null;
  expired: boolean;
  expiringSoon: boolean;
}

export interface BatchDTO {
  id: number;
  uuid: string;
  batchNumber: string;
  supplierId: number;
  supplierCode: string;
  supplierName: string;
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  purchaseOrderId?: number | null;
  purchaseOrderCode?: string | null;
  receivedDate: string;
  status: BatchStatus;
  earliestExpirationDate?: string | null;
  expired: boolean;
  expiringSoon: boolean;
  notes?: string | null;
  createdByUsername: string;
  createdAt: string;
  details: BatchDetailDTO[];
}

export interface BatchCreateRequest {
  batchNumber: string;
  supplierId: number;
  warehouseId: number;
  notes?: string | null;
  items: {
    itemId: number;
    quantityReceived: number;
    unitCost?: number | null;
    expirationDate?: string | null;
  }[];
}

export const BATCH_STATUS_LABELS: Record<BatchStatus, string> = {
  ACTIVE: 'Activo',
  EXHAUSTED: 'Agotado',
  EXPIRED: 'Vencido',
  QUARANTINE: 'Cuarentena',
};

export const BATCH_STATUS_COLORS: Record<BatchStatus, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  EXHAUSTED: 'bg-slate-100 text-slate-600 border-slate-200',
  EXPIRED: 'bg-red-50 text-red-700 border-red-200',
  QUARANTINE: 'bg-amber-50 text-amber-800 border-amber-200',
};
