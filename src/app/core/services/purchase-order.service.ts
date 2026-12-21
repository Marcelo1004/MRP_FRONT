import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import {
  PurchaseOrderCreateRequest,
  PurchaseOrderDTO,
  PurchaseOrderReceiveRequest,
  PurchaseOrderStatus,
} from '../../models/purchase-order.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/purchase-orders`;

@Injectable({ providedIn: 'root' })
export class PurchaseOrderService {
  private readonly http = inject(HttpClient);

  getAll(
    page = 0,
    size = 20,
    status?: PurchaseOrderStatus | '',
    supplierId?: number | null,
    search?: string
  ): Observable<PageResponse<PurchaseOrderDTO>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) params = params.set('status', status);
    if (supplierId) params = params.set('supplierId', supplierId);
    if (search && search.trim()) params = params.set('search', search.trim());
    return this.http.get<ApiResponse<PageResponse<PurchaseOrderDTO>>>(BASE, { params })
      .pipe(map(r => r.data!));
  }

  getById(id: number): Observable<PurchaseOrderDTO> {
    return this.http.get<ApiResponse<PurchaseOrderDTO>>(`${BASE}/${id}`)
      .pipe(map(r => r.data!));
  }

  create(req: PurchaseOrderCreateRequest): Observable<PurchaseOrderDTO> {
    return this.http.post<ApiResponse<PurchaseOrderDTO>>(BASE, req)
      .pipe(map(r => r.data!));
  }

  generateFromMrp(mrpRunId: number): Observable<PurchaseOrderDTO[]> {
    return this.http.post<ApiResponse<PurchaseOrderDTO[]>>(`${BASE}/from-mrp/${mrpRunId}`, {})
      .pipe(map(r => r.data || []));
  }

  approve(id: number): Observable<PurchaseOrderDTO> {
    return this.http.patch<ApiResponse<PurchaseOrderDTO>>(`${BASE}/${id}/approve`, {})
      .pipe(map(r => r.data!));
  }

  order(id: number): Observable<PurchaseOrderDTO> {
    return this.http.patch<ApiResponse<PurchaseOrderDTO>>(`${BASE}/${id}/order`, {})
      .pipe(map(r => r.data!));
  }

  cancel(id: number): Observable<PurchaseOrderDTO> {
    return this.http.patch<ApiResponse<PurchaseOrderDTO>>(`${BASE}/${id}/cancel`, {})
      .pipe(map(r => r.data!));
  }

  receive(id: number, req: PurchaseOrderReceiveRequest): Observable<PurchaseOrderDTO> {
    return this.http.post<ApiResponse<PurchaseOrderDTO>>(`${BASE}/${id}/receive`, req)
      .pipe(map(r => r.data!));
  }
}
