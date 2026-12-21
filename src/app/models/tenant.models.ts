export interface TenantSettings {
  id?: number;
  organizationId?: number;
  organizationCode?: string;
  name?: string;
  legalName?: string;
  tradeName?: string;
  nit?: string;
  manufacturingSector?: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  mapsUrl?: string | null;
  currency?: string;
  timezone?: string;
  dateFormat?: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  planCode?: string;
  planName?: string;
  subscriptionStatus?: string;
}

export interface TenantSettingsUpdateRequest {
  name?: string;
  legalName?: string;
  tradeName?: string;
  nit?: string;
  manufacturingSector?: string;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  mapsUrl?: string | null;
  currency?: string;
  timezone?: string;
  dateFormat?: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
}

export interface TenantUnitOfMeasure {
  id: number;
  code: string;
  name: string;
  symbol?: string;
  description?: string;
  active: boolean;
}

export interface TenantUnitOfMeasureRequest {
  code: string;
  name: string;
  symbol?: string;
  description?: string;
}
