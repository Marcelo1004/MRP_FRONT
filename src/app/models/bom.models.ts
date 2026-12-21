import { ItemUom } from './item.models';

export interface FinishedItemSummary {
  id: number;
  code: string;
  name: string;
  uom: ItemUom | string;
}

export interface BomItemResponseDTO {
  id: number;
  componentItemId: number;
  componentCode: string;
  componentName: string;
  uom: ItemUom | string;
  quantityRequired: number;
  scrapPercentage: number;
  standardCost: number;
  notes?: string | null;
}

export interface BomResponseDTO {
  id: number;
  uuid?: string;
  code: string;
  name: string;
  finishedItemId?: number;
  finishedItemCode?: string;
  finishedItemName?: string;
  finishedItem?: FinishedItemSummary;
  version: string;
  baseQuantity: number;
  isActive: boolean;
  notes?: string | null;
  itemsCount: number;
  components: BomItemResponseDTO[];
  moderationStatus?: 'APPROVED' | 'BLOCKED_BY_PLATFORM' | 'BLOCKED_BY_DEPENDENCY';
  moderationReason?: string | null;
  moderatedBy?: string | null;
  moderatedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

// Aliases for compatibility
export type BillOfMaterials = BomResponseDTO;
export type BomItem = BomItemResponseDTO;

export interface BomItemRequestDTO {
  componentItemId: number;
  quantityRequired: number;
  scrapPercentage: number;
  notes?: string | null;
}

export interface BomCreateRequest {
  code: string;
  name: string;
  finishedItemId: number;
  version: string;
  baseQuantity: number;
  notes?: string | null;
  items: BomItemRequestDTO[];
}

export type CreateBomRequest = BomCreateRequest;
