export interface BranchResponse {
  id: number;
  uuid: string;
  code: string;
  name: string;
  address: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BranchRequest {
  code: string;
  name: string;
  address?: string;
}

export interface OrganizationUsageResponse {
  organization: {
    id: number;
    code: string;
    name: string;
  };
  plan: {
    code: string;
    name: string;
  };
  usage: {
    branches: ResourceUsage;
    warehouses: ResourceUsage;
    products: ResourceUsage;
    suppliers?: ResourceUsage;
    users?: ResourceUsage;
  };
  complianceStatus?: string;
  compliant?: boolean;
  enabledFeatures?: string[];
  complianceViolations?: string[];
  customRolesCount?: number;
  usersWithCustomRolesCount?: number;
  previousPlanCode?: string | null;
  previousPlanName?: string | null;
  subscriptionExpiresAt?: string | null;
  subscriptionStatus?: string | null;
}

export interface ResourceUsage {
  used: number;
  limit: number | null;
  unlimited: boolean;
}

export interface PlanChangeRequest {
  planCode: string;
  billingPeriodUnit?: 'DAYS' | 'MONTHS' | 'YEARS';
  billingPeriodQuantity?: number;
  priceOptionId?: number;
}

export interface PlanSummary {
  code: string;
  name: string;
  maxBranches: number;
  maxWarehouses: number;
  maxProducts: number | null;
  unlimitedProducts: boolean;
  maxSuppliers?: number | null;
  unlimitedSuppliers?: boolean;
  maxInternalUsers?: number | null;
  unlimitedUsers?: boolean;
}

export interface PlanChangeResponse {
  organizationCode: string;
  organizationName: string;
  previousPlan: PlanSummary;
  currentPlan: PlanSummary;
  usage: {
    branches: ResourceUsage;
    warehouses: ResourceUsage;
    products: ResourceUsage;
    suppliers?: ResourceUsage;
    users?: ResourceUsage;
  };
  complianceStatus?: string;
  message: string;
  changedAt: string;
}

export interface SubscriptionHistory {
  id: number;
  planCode: string;
  planName: string;
  status: 'ACTIVE' | 'UPGRADED' | 'DOWNGRADED' | 'SUSPENDED' | 'EXPIRED' | 'CANCELLED';
  billingPeriodUnit?: 'DAYS' | 'MONTHS' | 'YEARS';
  billingPeriodQuantity?: number;
  priceAtPurchase?: number;
  currency?: string;
  startsAt: string;
  endsAt: string | null;
  notes: string | null;
}

export interface PlanDowngradeViolation {
  resource: string;
  used: number;
  limit: number | null;
  message: string;
}

