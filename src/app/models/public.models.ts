import { PageResponse } from './api.models';

export interface PublicPlanPriceOption {
  id: number;
  periodUnit: 'DAYS' | 'MONTHS' | 'YEARS';
  periodQuantity: number;
  price: number;
  currency: string;
}

export interface PublicPlan {
  code: string;
  name: string;
  description?: string;
  maxBranches: number;
  maxWarehouses: number;
  maxProducts: number | null;
  unlimitedProducts: boolean;
  maxSuppliers?: number | null;
  unlimitedSuppliers?: boolean;
  maxInternalUsers?: number | null;
  unlimitedUsers?: boolean;
  priceOptions?: PublicPlanPriceOption[];
  enabledFeatures?: string[];
}

export interface BusinessPublic {
  code: string;
  name: string;
  shortDescription: string | null;
  businessCategory: string | null;
  logoUrl: string | null;
  bannerUrl: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  address: string | null;
  onlinePaymentsEnabled?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  mapsUrl?: string | null;
}

export interface PublicProduct {
  id: number;
  uuid: string;
  code: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  availableForOrder: boolean;
  salePrice?: number | null;
  saleCurrency?: string;
  availabilityStatus?: 'IN_STOCK' | 'LOW_STOCK' | 'BACKORDER' | 'OUT_OF_STOCK';
  availabilityLabel?: string;
  allowBackorder?: boolean;
}

export interface StorePaymentConfig {
  organizationCode?: string;
  organizationName?: string;
  qrUrl?: string | null;
  cardAccount?: string | null;
  bankName?: string | null;
  accountNumber?: string | null;
  accountHolder?: string | null;
  instructions?: string | null;
  enabledMethods: string[];
  hasQrConfigured?: boolean;
  hasCardAccountConfigured?: boolean;
  onlinePaymentsEnabled?: boolean;
  availablePaymentMethods?: string[];
}

export interface BusinessRegistrationRequest {
  organization: {
    name: string;
    code: string;
    shortDescription?: string;
    businessCategory?: string;
    contactEmail?: string;
    contactPhone?: string;
    address?: string;
    logoUrl?: string;
    bannerUrl?: string;
  };
  admin: {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    password: string;
  };
  planCode: string;
}

export interface BusinessRegistrationResponse {
  organizationCode: string;
  organizationName: string;
  adminUsername: string;
  planCode: string;
  message: string;
}
