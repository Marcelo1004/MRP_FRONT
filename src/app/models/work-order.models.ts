export type WorkOrderStatus =
  | 'SUGGESTED'
  | 'RELEASED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface WorkOrderDetailDTO {
  id: number;
  componentItemId: number;
  componentCode: string;
  componentName: string;
  componentUom: string;
  plannedQuantity: number;
  consumedQuantity: number;
  remainingQuantity: number;
}

export interface WorkOrderDTO {
  id: number;
  uuid: string;
  code: string;
  itemId: number;
  itemCode: string;
  itemName: string;
  itemUom: string;
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  mrpRunId?: number | null;
  mrpRunCode?: string | null;
  mpsId?: number | null;
  mpsCode?: string | null;
  quantity: number;
  producedQuantity: number;
  remainingQuantity: number;
  startDate: string;
  endDate?: string | null;
  status: WorkOrderStatus;
  notes?: string | null;
  createdByUsername: string;
  createdAt: string;
  updatedAt: string;
  details: WorkOrderDetailDTO[];
}

export interface WorkOrderCreateRequest {
  itemId: number;
  warehouseId: number;
  quantity: number;
  startDate?: string | null;
  endDate?: string | null;
  mpsId?: number | null;
  notes?: string | null;
  details?: { componentItemId: number; plannedQuantity: number }[];
}

export interface WorkOrderConsumeRequest {
  notes?: string | null;
  lines?: { componentItemId: number; quantity: number }[];
}

export interface WorkOrderCompleteRequest {
  producedQuantity?: number | null;
  markCompleted?: boolean | null;
  notes?: string | null;
}

export const WO_STATUS_LABELS: Record<WorkOrderStatus, string> = {
  SUGGESTED: 'Sugerida',
  RELEASED: 'Autorizada',
  IN_PROGRESS: 'En Producción',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
};

export const WO_STATUS_COLORS: Record<WorkOrderStatus, string> = {
  SUGGESTED: 'bg-amber-50 text-amber-800 border-amber-200',
  RELEASED: 'bg-sky-50 text-sky-800 border-sky-200',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  COMPLETED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
};
