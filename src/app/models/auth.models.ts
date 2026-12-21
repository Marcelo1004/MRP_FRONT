// ── Auth DTOs ─────────────────────────────────────────────────────
export interface LoginRequest {
  username: string;
  password: string;
}

export interface UserResponseDTO {
  id: number;
  uuid: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  isActive: boolean;
  roles: string[];
  organizationId?: number;
  organizationCode?: string;
  organizationName?: string;
  logoUrl?: string;
  bannerUrl?: string;
  avatarUrl?: string;
  phone?: string;
  address?: string;
  city?: string;
  documentId?: string;
}

export interface StoreMembershipItemDTO {
  id?: number;
  organizationId: number;
  organizationName: string;
  organizationCode: string;
  logoUrl?: string;
  bannerUrl?: string;
  planCode?: string;
  planName?: string;
  subscriptionStatus?: string;
  complianceStatus?: string;
  userRole?: string;
  roleName?: string;
  isOwner?: boolean;
  isCurrent?: boolean;
  isDefault?: boolean;
  joinedAt?: string;
}

export interface LoginResponse {
  accessToken?: string;
  tokenType?: string;
  expiresInSeconds?: number;
  user?: UserResponseDTO;
  requiresStoreSelection?: boolean;
  selectionToken?: string;
  availableStores?: StoreMembershipItemDTO[];
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  confirmPassword?: string;
  firstName?: string;
  lastName?: string;
  companyName: string;
  organizationName?: string;
  rubro?: string;
  organizationRubro?: string;
  nit?: string;
  organizationNit?: string;
  code?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  shortDescription?: string;
  logoUrl?: string;
  bannerUrl?: string;
  planCode?: string;
  billingPeriodUnit?: string;
  billingPeriodQuantity?: number;
}

export interface SelectOrganizationRequest {
  organizationId: number;
}

export interface RegisterOrganizationRequest {
  companyName: string;
  name?: string;
  rubro?: string;
  nit?: string;
  phone?: string;
  email?: string;
  address?: string;
  code?: string;
  contactEmail?: string;
  contactPhone?: string;
  shortDescription?: string;
  logoUrl?: string;
  bannerUrl?: string;
  planCode?: string;
  billingPeriodUnit?: string;
  billingPeriodQuantity?: number;
}

export interface UserInfo {
  userId: number;
  username: string;
  roles: string[];
  fullName?: string;
  email?: string;
  organizationId?: number;
  organizationCode?: string;
  organizationName?: string;
  logoUrl?: string;
  bannerUrl?: string;
  avatarUrl?: string;
  phone?: string;
  address?: string;
  city?: string;
  documentId?: string;
}
