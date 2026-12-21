// ── Supplier DTOs ──────────────────────────────────────────────────
export interface Supplier {
  id: number;
  uuid: string;
  code: string;
  name: string;
  legalName: string | null;
  taxId: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  isActive: boolean;
  active?: boolean;
  moderationStatus?: 'APPROVED' | 'BLOCKED_BY_PLATFORM';
  moderationReason?: string | null;
  moderatedBy?: string | null;
  moderatedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupplierRequest {
  code: string;
  name: string;
  legalName?: string | null;
  taxId: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  contactName?: string | null;
}

export interface UpdateSupplierRequest {
  code: string;
  name: string;
  legalName?: string | null;
  taxId: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  contactName?: string | null;
}
