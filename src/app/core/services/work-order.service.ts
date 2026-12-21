import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import {
  WorkOrderCompleteRequest,
  WorkOrderConsumeRequest,
  WorkOrderCreateRequest,
  WorkOrderDTO,
  WorkOrderStatus,
} from '../../models/work-order.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/work-orders`;

@Injectable({ providedIn: 'root' })
export class WorkOrderService {
  private readonly http = inject(HttpClient);

  getAll(
    page = 0,
    size = 20,
    status?: WorkOrderStatus | '',
    itemId?: number | null,
    search?: string
  ): Observable<PageResponse<WorkOrderDTO>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) params = params.set('status', status);
    if (itemId) params = params.set('itemId', itemId);
    if (search && search.trim()) params = params.set('search', search.trim());
    return this.http.get<ApiResponse<PageResponse<WorkOrderDTO>>>(BASE, { params })
      .pipe(map(r => r.data!));
  }

  getById(id: number): Observable<WorkOrderDTO> {
    return this.http.get<ApiResponse<WorkOrderDTO>>(`${BASE}/${id}`)
      .pipe(map(r => r.data!));
  }

  create(req: WorkOrderCreateRequest): Observable<WorkOrderDTO> {
    return this.http.post<ApiResponse<WorkOrderDTO>>(BASE, req)
      .pipe(map(r => r.data!));
  }

  generateFromMrp(mrpRunId: number): Observable<WorkOrderDTO[]> {
    return this.http.post<ApiResponse<WorkOrderDTO[]>>(`${BASE}/from-mrp/${mrpRunId}`, {})
      .pipe(map(r => r.data || []));
  }

  release(id: number): Observable<WorkOrderDTO> {
    return this.http.patch<ApiResponse<WorkOrderDTO>>(`${BASE}/${id}/release`, {})
      .pipe(map(r => r.data!));
  }

  start(id: number): Observable<WorkOrderDTO> {
    return this.http.patch<ApiResponse<WorkOrderDTO>>(`${BASE}/${id}/start`, {})
      .pipe(map(r => r.data!));
  }

  consume(id: number, req?: WorkOrderConsumeRequest): Observable<WorkOrderDTO> {
    return this.http.post<ApiResponse<WorkOrderDTO>>(`${BASE}/${id}/consume`, req ?? {})
      .pipe(map(r => r.data!));
  }

  complete(id: number, req?: WorkOrderCompleteRequest): Observable<WorkOrderDTO> {
    return this.http.post<ApiResponse<WorkOrderDTO>>(`${BASE}/${id}/complete`, req ?? {})
      .pipe(map(r => r.data!));
  }

  cancel(id: number): Observable<WorkOrderDTO> {
    return this.http.patch<ApiResponse<WorkOrderDTO>>(`${BASE}/${id}/cancel`, {})
      .pipe(map(r => r.data!));
  }
}
