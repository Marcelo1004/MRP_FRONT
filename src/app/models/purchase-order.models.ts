export type PurchaseOrderStatus =
  | 'SUGGESTED'
  | 'APPROVED'
  | 'ORDERED'
  | 'PARTIALLY_RECEIVED'
  | 'RECEIVED'
  | 'CANCELLED';

export interface PurchaseOrderDetailDTO {
  id: number;
  itemId: number;
  itemCode: string;
  itemName: string;
  uom: string;
  quantity: number;
  unitCost: number;
  receivedQuantity: number;
  remainingQuantity: number;
  lineTotal: number;
}

export interface PurchaseOrderDTO {
  id: number;
  uuid: string;
  code: string;
  supplierId: number;
  supplierCode: string;
  supplierName: string;
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  mrpRunId?: number | null;
  mrpRunCode?: string | null;
  orderDate: string;
  expectedDate?: string | null;
  status: PurchaseOrderStatus;
  notes?: string | null;
  totalEstimatedCost: number;
  createdByUsername: string;
  createdAt: string;
  updatedAt: string;
  details: PurchaseOrderDetailDTO[];
}

export interface PurchaseOrderCreateRequest {
  supplierId: number;
  warehouseId: number;
  expectedDate?: string | null;
  notes?: string | null;
  items: { itemId: number; quantity: number; unitCost?: number | null }[];
}

export interface PurchaseOrderReceiveRequest {
  batchNumber?: string | null;
  notes?: string | null;
  lines: { itemId: number; quantity: number; expirationDate?: string | null }[];
}

export const PO_STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  SUGGESTED: 'Sugerida',
  APPROVED: 'Aprobada',
  ORDERED: 'Emitida',
  PARTIALLY_RECEIVED: 'Recibida Parcial',
  RECEIVED: 'Recibida',
  CANCELLED: 'Cancelada',
};

export const PO_STATUS_COLORS: Record<PurchaseOrderStatus, string> = {
  SUGGESTED: 'bg-amber-50 text-amber-800 border-amber-200',
  APPROVED: 'bg-sky-50 text-sky-800 border-sky-200',
  ORDERED: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  PARTIALLY_RECEIVED: 'bg-violet-50 text-violet-800 border-violet-200',
  RECEIVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
};
