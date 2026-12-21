export interface PlatformOrganizationSummary {
  id: number;
  name: string;
  code: string;
  taxId?: string;
  email?: string;
  phone?: string;
  category?: string;
  plan?: string;
  subscriptionStatus?: string;
  complianceStatus?: string;
  isActive: boolean;
  publicCatalogEnabled: boolean;
  publicProfileModerationStatus?: 'APPROVED' | 'BLOCKED_BY_PLATFORM';
  publicProfileModerationReason?: string;
  publicProfileModeratedBy?: string;
  publicProfileModeratedAt?: string;
  logoUrl?: string;
  createdAt?: string;
  suspendedAt?: string;
  suspendedBy?: string;
  suspensionReason?: string;
}

export interface PlatformOrganizationDetail {
  organization: PlatformOrganizationSummary;
  branchesCount: number;
  warehousesCount: number;
  usersCount: number;
  itemsCount: number;
  bomsCount: number;
  mpsCount: number;
  ordersCount: number;
  mrpRunsCount: number;
  blockedItemsCount: number;
  blockedImagesCount: number;
  blockedBomsCount?: number;
  blockedMpsCount?: number;
  blockedSuppliersCount?: number;
}

export interface PlatformItem {
  id: number;
  code: string;
  name: string;
  description?: string;
  itemType: string;
  uom: string;
  leadTimeDays: number;
  safetyStock: number;
  standardCost: number;
  isActive: boolean;
  imageUrl?: string;
  moderationStatus: 'APPROVED' | 'BLOCKED_BY_PLATFORM' | 'BLOCKED_BY_DEPENDENCY';
  moderationReason?: string;
  moderatedBy?: string;
  moderatedAt?: string;
  imageModerationStatus: 'APPROVED' | 'BLOCKED_BY_PLATFORM';
  imageModerationReason?: string;
  preferredSupplierName?: string;
}

export interface PlatformSuspendRequest {
  reason: string;
}

export interface PlatformItemModerateRequest {
  action: 'APPROVE' | 'BLOCK';
  reason?: string;
}

export interface PlatformModerateRequest {
  action: 'APPROVE' | 'BLOCK';
  reason?: string;
}
