import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PageResponse } from '../../models/api.models';
import {
  PlatformOrganizationSummary,
  PlatformOrganizationDetail,
  PlatformItem,
  PlatformSuspendRequest,
  PlatformItemModerateRequest,
} from '../../models/platform.models';

const BASE = `${environment.apiUrl}/platform/organizations`;

@Injectable({ providedIn: 'root' })
export class PlatformService {
  private readonly http = inject(HttpClient);

  getOrganizations(params?: {
    search?: string;
    isActive?: boolean;
    plan?: string;
    category?: string;
    page?: number;
    size?: number;
  }): Observable<PageResponse<PlatformOrganizationSummary>> {
    let httpParams = new HttpParams();
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.isActive !== undefined && params.isActive !== null) httpParams = httpParams.set('isActive', params.isActive.toString());
    if (params?.plan) httpParams = httpParams.set('plan', params.plan);
    if (params?.category) httpParams = httpParams.set('category', params.category);
    if (params?.page !== undefined) httpParams = httpParams.set('page', params.page.toString());
    if (params?.size !== undefined) httpParams = httpParams.set('size', params.size.toString());

    return this.http
      .get<ApiResponse<PageResponse<PlatformOrganizationSummary>>>(BASE, { params: httpParams })
      .pipe(map((res) => res.data!));
  }

  getOrganizationDetail(id: number): Observable<PlatformOrganizationDetail> {
    return this.http
      .get<ApiResponse<PlatformOrganizationDetail>>(`${BASE}/${id}`)
      .pipe(map((res) => res.data!));
  }

  suspendOrganization(id: number, reason: string): Observable<PlatformOrganizationSummary> {
    return this.http
      .post<ApiResponse<PlatformOrganizationSummary>>(`${BASE}/${id}/suspend`, { reason })
      .pipe(map((res) => res.data!));
  }

  reactivateOrganization(id: number): Observable<PlatformOrganizationSummary> {
    return this.http
      .post<ApiResponse<PlatformOrganizationSummary>>(`${BASE}/${id}/reactivate`, {})
      .pipe(map((res) => res.data!));
  }

  togglePublicCatalog(id: number): Observable<PlatformOrganizationSummary> {
    return this.http
      .post<ApiResponse<PlatformOrganizationSummary>>(`${BASE}/${id}/toggle-public-catalog`, {})
      .pipe(map((res) => res.data!));
  }

  getBranches(id: number): Observable<any[]> {
    return this.http
      .get<ApiResponse<any[]>>(`${BASE}/${id}/branches`)
      .pipe(map((res) => res.data || []));
  }

  getWarehouses(id: number): Observable<any[]> {
    return this.http
      .get<ApiResponse<any[]>>(`${BASE}/${id}/warehouses`)
      .pipe(map((res) => res.data || []));
  }

  getItems(
    id: number,
    params?: {
      search?: string;
      itemType?: string;
      isActive?: boolean;
      moderationStatus?: string;
      imageModerationStatus?: string;
      hasImage?: boolean;
      page?: number;
      size?: number;
    }
  ): Observable<PageResponse<PlatformItem>> {
    let httpParams = new HttpParams();
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.itemType) httpParams = httpParams.set('itemType', params.itemType);
    if (params?.isActive !== undefined && params.isActive !== null) httpParams = httpParams.set('isActive', params.isActive.toString());
    if (params?.moderationStatus) httpParams = httpParams.set('moderationStatus', params.moderationStatus);
    if (params?.imageModerationStatus) httpParams = httpParams.set('imageModerationStatus', params.imageModerationStatus);
    if (params?.hasImage !== undefined && params.hasImage !== null) httpParams = httpParams.set('hasImage', params.hasImage.toString());
    if (params?.page !== undefined) httpParams = httpParams.set('page', params.page.toString());
    if (params?.size !== undefined) httpParams = httpParams.set('size', params.size.toString());

    return this.http
      .get<ApiResponse<PageResponse<PlatformItem>>>(`${BASE}/${id}/items`, { params: httpParams })
      .pipe(map((res) => res.data!));
  }

  getSuppliers(id: number, params?: { search?: string; moderationStatus?: string; page?: number; size?: number }): Observable<PageResponse<any>> {
    let httpParams = new HttpParams().set('page', (params?.page || 0).toString()).set('size', (params?.size || 20).toString());
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.moderationStatus) httpParams = httpParams.set('moderationStatus', params.moderationStatus);
    return this.http
      .get<ApiResponse<PageResponse<any>>>(`${BASE}/${id}/suppliers`, { params: httpParams })
      .pipe(map((res) => res.data!));
  }

  getBoms(id: number, params?: { search?: string; moderationStatus?: string; page?: number; size?: number }): Observable<PageResponse<any>> {
    let httpParams = new HttpParams().set('page', (params?.page || 0).toString()).set('size', (params?.size || 20).toString());
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.moderationStatus) httpParams = httpParams.set('moderationStatus', params.moderationStatus);
    return this.http
      .get<ApiResponse<PageResponse<any>>>(`${BASE}/${id}/boms`, { params: httpParams })
      .pipe(map((res) => res.data!));
  }

  getMps(id: number, params?: { search?: string; moderationStatus?: string; page?: number; size?: number }): Observable<PageResponse<any>> {
    let httpParams = new HttpParams().set('page', (params?.page || 0).toString()).set('size', (params?.size || 20).toString());
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.moderationStatus) httpParams = httpParams.set('moderationStatus', params.moderationStatus);
    return this.http
      .get<ApiResponse<PageResponse<any>>>(`${BASE}/${id}/mps`, { params: httpParams })
      .pipe(map((res) => res.data!));
  }

  getInventory(id: number, page = 0, size = 20): Observable<PageResponse<any>> {
    const params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    return this.http
      .get<ApiResponse<PageResponse<any>>>(`${BASE}/${id}/inventory`, { params })
      .pipe(map((res) => res.data!));
  }

  getMrpRuns(id: number, page = 0, size = 20): Observable<PageResponse<any>> {
    const params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    return this.http
      .get<ApiResponse<PageResponse<any>>>(`${BASE}/${id}/mrp`, { params })
      .pipe(map((res) => res.data!));
  }

  getCustomerOrders(id: number, page = 0, size = 20): Observable<PageResponse<any>> {
    const params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    return this.http
      .get<ApiResponse<PageResponse<any>>>(`${BASE}/${id}/orders`, { params })
      .pipe(map((res) => res.data!));
  }

  moderateItem(id: number, itemId: number, action: 'APPROVE' | 'BLOCK', reason?: string): Observable<PlatformItem> {
    const body: PlatformItemModerateRequest = { action, reason };
    return this.http
      .post<ApiResponse<PlatformItem>>(`${BASE}/${id}/items/${itemId}/moderate`, body)
      .pipe(map((res) => res.data!));
  }

  moderateItemImage(id: number, itemId: number, action: 'APPROVE' | 'BLOCK', reason?: string): Observable<PlatformItem> {
    const body: PlatformItemModerateRequest = { action, reason };
    return this.http
      .post<ApiResponse<PlatformItem>>(`${BASE}/${id}/items/${itemId}/moderate-image`, body)
      .pipe(map((res) => res.data!));
  }

  moderateBom(id: number, bomId: number, action: 'APPROVE' | 'BLOCK', reason?: string): Observable<any> {
    const body: PlatformItemModerateRequest = { action, reason };
    return this.http
      .post<ApiResponse<any>>(`${BASE}/${id}/boms/${bomId}/moderate`, body)
      .pipe(map((res) => res.data!));
  }

  moderateMps(id: number, mpsId: number, action: 'APPROVE' | 'BLOCK', reason?: string): Observable<any> {
    const body: PlatformItemModerateRequest = { action, reason };
    return this.http
      .post<ApiResponse<any>>(`${BASE}/${id}/mps/${mpsId}/moderate`, body)
      .pipe(map((res) => res.data!));
  }

  moderateSupplier(id: number, supplierId: number, action: 'APPROVE' | 'BLOCK', reason?: string): Observable<any> {
    const body: PlatformItemModerateRequest = { action, reason };
    return this.http
      .post<ApiResponse<any>>(`${BASE}/${id}/suppliers/${supplierId}/moderate`, body)
      .pipe(map((res) => res.data!));
  }

  moderatePublicProfile(id: number, action: 'APPROVE' | 'BLOCK', reason?: string): Observable<PlatformOrganizationSummary> {
    const body: PlatformItemModerateRequest = { action, reason };
    return this.http
      .post<ApiResponse<PlatformOrganizationSummary>>(`${BASE}/${id}/profile/moderate`, body)
      .pipe(map((res) => res.data!));
  }

  getItemImageEvidence(id: number, itemId: number): Observable<Blob> {
    return this.http.get(`${BASE}/${id}/items/${itemId}/image`, { responseType: 'blob' });
  }

  // ── SuperAdmin Tenant User Management ─────────────────────────────────────

  getTenantUsers(id: number, page = 0, size = 20): Observable<PageResponse<any>> {
    const params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    return this.http
      .get<ApiResponse<PageResponse<any>>>(`${BASE}/${id}/users`, { params })
      .pipe(map((res) => res.data!));
  }

  createTenantUser(id: number, data: any): Observable<any> {
    return this.http
      .post<ApiResponse<any>>(`${BASE}/${id}/users`, data)
      .pipe(map((res) => res.data!));
  }

  updateTenantUser(id: number, userId: number, data: any): Observable<any> {
    return this.http
      .put<ApiResponse<any>>(`${BASE}/${id}/users/${userId}`, data)
      .pipe(map((res) => res.data!));
  }

  toggleTenantUserStatus(id: number, userId: number): Observable<any> {
    return this.http
      .patch<ApiResponse<any>>(`${BASE}/${id}/users/${userId}/toggle-status`, {})
      .pipe(map((res) => res.data!));
  }

  resetTenantUserPassword(id: number, userId: number, newPassword: string): Observable<void> {
    return this.http
      .post<ApiResponse<void>>(`${BASE}/${id}/users/${userId}/reset-password`, { newPassword })
      .pipe(map(() => void 0));
  }

  // ── SuperAdmin Tenant Role & Permission Management ───────────────────────

  getTenantRoles(id: number): Observable<any[]> {
    return this.http
      .get<ApiResponse<any[]>>(`${BASE}/${id}/roles`)
      .pipe(map((res) => res.data || []));
  }

  createTenantRole(id: number, data: any): Observable<any> {
    return this.http
      .post<ApiResponse<any>>(`${BASE}/${id}/roles`, data)
      .pipe(map((res) => res.data!));
  }

  updateTenantRole(id: number, roleId: number, data: any): Observable<any> {
    return this.http
      .put<ApiResponse<any>>(`${BASE}/${id}/roles/${roleId}`, data)
      .pipe(map((res) => res.data!));
  }

  getTenantRolePermissions(id: number, roleId: number): Observable<any> {
    return this.http
      .get<ApiResponse<any>>(`${BASE}/${id}/roles/${roleId}/permissions`)
      .pipe(map((res) => res.data!));
  }

  updateTenantRolePermissions(id: number, roleId: number, permissions: any[]): Observable<any> {
    return this.http
      .put<ApiResponse<any>>(`${BASE}/${id}/roles/${roleId}/permissions`, { permissions })
      .pipe(map((res) => res.data!));
  }
}
