import { ItemUom } from './item.models';

export type MpsStatus = 'DRAFT' | 'ACTIVE' | 'CLOSED';

export interface MpsDetailRequestDTO {
  itemId: number;
  plannedQuantity: number;
  requiredDate: string;
}

export interface MpsCreateRequest {
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  status?: MpsStatus | null;
  details: MpsDetailRequestDTO[];
}

export interface MpsDetailResponseDTO {
  id: number;
  itemId: number;
  itemCode: string;
  itemName: string;
  uom: ItemUom | string;
  plannedQuantity: number;
  requiredDate: string;
}

export interface MpsResponseDTO {
  id: number;
  uuid?: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  status: MpsStatus;
  createdById?: number;
  createdByUsername?: string;
  itemsCount: number;
  details: MpsDetailResponseDTO[];
  moderationStatus?: 'APPROVED' | 'BLOCKED_BY_PLATFORM' | 'BLOCKED_BY_DEPENDENCY';
  moderationReason?: string | null;
  moderatedBy?: string | null;
  moderatedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}
