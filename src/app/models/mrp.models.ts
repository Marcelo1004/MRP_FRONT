import { ItemUom } from './item.models';
import { Supplier } from './supplier.models';
import { FinishedItemSummary } from './bom.models';

export type MrpRunStatus =
  | 'PENDING'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CALCULATED'
  | 'PURCHASES_PROPOSED'
  | 'CONFIRMED'
  | 'CANCELLED';

export interface BomSummaryDTO {
  id: number;
  code: string;
  version: string;
}

export interface MrpExplosionItemDTO {
  componentId: number;
  componentCode: string;
  componentName: string;
  uom: ItemUom | string;
  grossRequirement: number;
  currentPhysicalStock: number;
  currentAllocatedStock: number;
  currentAvailableStock: number;
  safetyStock: number;
  netRequirement: number;
  leadTimeDays: number;
  suggestedOrderDate: string; // YYYY-MM-DD
  isUrgent: boolean;
  supplier?: Supplier | null;
  estimatedUnitCost: number;
  totalCost: number;
}

export interface MrpCalculationRequestDTO {
  finishedItemId: number;
  plannedQuantity: number;
  targetDate: string; // YYYY-MM-DD
}

export interface MrpCalculationResultDTO {
  finishedItemId?: number;
  finishedItemCode?: string;
  finishedItemName?: string;
  finishedItem?: FinishedItemSummary;
  bomId?: number;
  bomCode?: string;
  bomVersion?: string;
  bomUsed?: BomSummaryDTO;
  plannedQuantity: number;
  targetDate: string; // YYYY-MM-DD
  totalEstimatedCost: number;
  hasShortages: boolean;
  explosion: MrpExplosionItemDTO[];
}

export interface MrpRunCreateDTO {
  finishedItemId: number;
  plannedQuantity: number;
  targetDate: string; // YYYY-MM-DD
  notes?: string | null;
}

export interface MrpRunListDTO {
  id: number;
  uuid: string;
  runCode: string;
  status: MrpRunStatus;
  finishedItemId?: number;
  finishedItemCode?: string;
  finishedItemName?: string;
  finishedItem?: FinishedItemSummary;
  plannedQuantity: number;
  targetDate: string;
  executedByUsername: string;
  totalShortageItems: number;
  totalPurchaseEstimatedCost: number;
  items: MrpExplosionItemDTO[];
  startedAt?: string | null;
  completedAt?: string | null;
  errorMessage?: string | null;
  createdAt: string;
  mpsPlanId?: number | null;
  mpsPlanCode?: string | null;
  mpsPlanName?: string | null;
}

export interface MrpRunResponseDTO {
  runId: number;
  uuid: string;
  runCode: string;
  status: MrpRunStatus;
  finishedItemId?: number;
  finishedItemCode?: string;
  finishedItemName?: string;
  finishedItem?: FinishedItemSummary;
  plannedQuantity: number;
  targetDate: string;
  executedByUsername: string;
  totalShortageItems: number;
  totalPurchaseEstimatedCost: number;
  items: MrpExplosionItemDTO[];
  createdAt: string;
}

// Aliases for compatibility
export type MrpRun = MrpRunListDTO;
export type MrpRunItem = MrpExplosionItemDTO;

export const MRP_STATUS_LABELS: Record<MrpRunStatus, string> = {
  PENDING:            'Pendiente',
  RUNNING:            'Ejecutando',
  COMPLETED:          'Completado',
  FAILED:             'Fallido',
  CALCULATED:         'Calculado',
  PURCHASES_PROPOSED: 'Compras Propuestas',
  CONFIRMED:          'Confirmado',
  CANCELLED:          'Cancelado',
};

export const MRP_STATUS_COLORS: Record<MrpRunStatus, string> = {
  PENDING:            'text-amber-700 bg-amber-50 border border-amber-200',
  RUNNING:            'text-blue-700 bg-blue-50 border border-blue-200',
  COMPLETED:          'text-emerald-700 bg-emerald-50 border border-emerald-200',
  FAILED:             'text-red-700 bg-red-50 border border-red-200',
  CALCULATED:         'text-sky-700 bg-sky-50 border border-sky-200',
  PURCHASES_PROPOSED: 'text-indigo-700 bg-indigo-50 border border-indigo-200',
  CONFIRMED:          'text-emerald-700 bg-emerald-50 border border-emerald-200',
  CANCELLED:          'text-slate-600 bg-slate-100 border border-slate-200',
};
