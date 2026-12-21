import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiResponse } from '../../models/api.models';
import { environment } from '../../../environments/environment';

export interface PlatformPriceOption {
  id?: number;
  periodUnit: 'DAYS' | 'MONTHS' | 'YEARS';
  periodQuantity: number;
  price: number;
  currency: string;
  isActive: boolean;
}

export interface PlatformPlan {
  id: number;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  displayOrder: number;
  maxBranches: number;
  maxWarehouses: number;
  maxProducts: number | null;
  unlimitedProducts: boolean;
  maxSuppliers: number | null;
  unlimitedSuppliers: boolean;
  maxInternalUsers: number | null;
  unlimitedUsers: boolean;
  tenantCount: number;
  enabledFeatures: string[];
  priceOptions: PlatformPriceOption[];
}

export interface CreatePlanRequest {
  code: string;
  name: string;
  description?: string;
  displayOrder?: number;
  maxBranches: number;
  maxWarehouses: number;
  maxProducts?: number | null;
  unlimitedProducts?: boolean;
  maxSuppliers?: number | null;
  unlimitedSuppliers?: boolean;
  maxInternalUsers?: number | null;
  unlimitedUsers?: boolean;
  enabledFeatures?: string[];
  priceOptions?: {
    periodUnit: 'DAYS' | 'MONTHS' | 'YEARS';
    periodQuantity: number;
    price: number;
    currency: string;
    active?: boolean;
  }[];
}

export interface UpdatePlanRequest {
  name: string;
  description?: string;
  displayOrder?: number;
  maxBranches: number;
  maxWarehouses: number;
  maxProducts?: number | null;
  unlimitedProducts?: boolean;
  maxSuppliers?: number | null;
  unlimitedSuppliers?: boolean;
  maxInternalUsers?: number | null;
  unlimitedUsers?: boolean;
  enabledFeatures?: string[];
  priceOptions?: {
    periodUnit: 'DAYS' | 'MONTHS' | 'YEARS';
    periodQuantity: number;
    price: number;
    currency: string;
    active?: boolean;
  }[];
}

export interface CreatePriceOptionRequest {
  periodUnit: 'DAYS' | 'MONTHS' | 'YEARS';
  periodQuantity: number;
  price: number;
  currency?: string;
  active?: boolean;
}

function mapBackendPlanToFrontend(raw: any): PlatformPlan {
  if (!raw) return raw;

  const enabledFeatures: string[] = [];
  if (Array.isArray(raw.features)) {
    for (const f of raw.features) {
      if (f && f.enabled) {
        enabledFeatures.push(f.featureCode);
      }
    }
  } else if (Array.isArray(raw.enabledFeatures)) {
    enabledFeatures.push(...raw.enabledFeatures);
  }

  const priceOptions: PlatformPriceOption[] = Array.isArray(raw.priceOptions)
    ? raw.priceOptions.map((p: any) => ({
        id: p.id,
        periodUnit: p.periodUnit,
        periodQuantity: p.periodQuantity,
        price: p.price,
        currency: p.currency || 'USD',
        isActive: p.active !== undefined ? p.active : (p.isActive !== undefined ? p.isActive : true),
      }))
    : [];

  return {
    id: raw.id,
    code: raw.code || '',
    name: raw.name || '',
    description: raw.description || null,
    isActive: Boolean(raw.isActive),
    displayOrder: raw.displayOrder || 0,
    maxBranches: raw.maxBranches || 1,
    maxWarehouses: raw.maxWarehouses || 1,
    maxProducts: raw.maxProducts !== undefined ? raw.maxProducts : null,
    unlimitedProducts: raw.unlimitedProducts || raw.maxProducts === null,
    maxSuppliers: raw.maxSuppliers !== undefined ? raw.maxSuppliers : null,
    unlimitedSuppliers: raw.unlimitedSuppliers || raw.maxSuppliers === null,
    maxInternalUsers: raw.maxInternalUsers !== undefined ? raw.maxInternalUsers : null,
    unlimitedUsers: raw.unlimitedUsers || raw.maxInternalUsers === null,
    tenantCount: raw.tenantCount || 0,
    enabledFeatures,
    priceOptions,
  };
}

function toBackendFeatures(featureCodes?: string[]): any[] {
  if (!featureCodes) return [];
  return featureCodes.map(code => ({
    featureCode: code,
    featureLabel: code,
    enabled: true
  }));
}

@Injectable({ providedIn: 'root' })
export class PlatformPlanService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/platform/plans`;

  getPlans(): Observable<PlatformPlan[]> {
    return this.http.get<ApiResponse<any[]>>(this.baseUrl).pipe(
      map(res => (res.data || []).map(mapBackendPlanToFrontend))
    );
  }

  getPlan(id: number): Observable<PlatformPlan> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/${id}`).pipe(
      map(res => mapBackendPlanToFrontend(res.data))
    );
  }

  createPlan(req: CreatePlanRequest): Observable<PlatformPlan> {
    const payload = {
      ...req,
      features: toBackendFeatures(req.enabledFeatures),
      priceOptions: req.priceOptions?.map(p => ({
        periodUnit: p.periodUnit,
        periodQuantity: p.periodQuantity,
        price: p.price,
        currency: p.currency || 'USD',
        active: p.active !== undefined ? p.active : true
      }))
    };
    return this.http.post<ApiResponse<any>>(this.baseUrl, payload).pipe(
      map(res => mapBackendPlanToFrontend(res.data))
    );
  }

  updatePlan(id: number, req: UpdatePlanRequest): Observable<PlatformPlan> {
    const payload = {
      ...req,
      features: toBackendFeatures(req.enabledFeatures),
      priceOptions: req.priceOptions?.map(p => ({
        periodUnit: p.periodUnit,
        periodQuantity: p.periodQuantity,
        price: p.price,
        currency: p.currency || 'USD',
        active: p.active !== undefined ? p.active : true
      }))
    };
    return this.http.put<ApiResponse<any>>(`${this.baseUrl}/${id}`, payload).pipe(
      map(res => mapBackendPlanToFrontend(res.data))
    );
  }

  togglePlanStatus(id: number): Observable<PlatformPlan> {
    return this.http.patch<ApiResponse<any>>(`${this.baseUrl}/${id}/toggle-status`, {}).pipe(
      map(res => mapBackendPlanToFrontend(res.data))
    );
  }

  addPriceOption(planId: number, req: CreatePriceOptionRequest): Observable<PlatformPlan> {
    const payload = {
      periodUnit: req.periodUnit,
      periodQuantity: req.periodQuantity,
      price: req.price,
      currency: req.currency || 'USD',
      active: req.active !== undefined ? req.active : true
    };
    return this.http.post<ApiResponse<any>>(`${this.baseUrl}/${planId}/prices`, payload).pipe(
      map(res => mapBackendPlanToFrontend(res.data))
    );
  }

  togglePriceOptionStatus(planId: number, priceId: number): Observable<PlatformPlan> {
    return this.http.patch<ApiResponse<any>>(`${this.baseUrl}/${planId}/prices/${priceId}/toggle-status?active=true`, {}).pipe(
      map(res => mapBackendPlanToFrontend(res.data))
    );
  }
}
