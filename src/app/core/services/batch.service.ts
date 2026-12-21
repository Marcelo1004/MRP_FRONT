import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import { BatchCreateRequest, BatchDTO, BatchStatus } from '../../models/batch.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/batches`;

@Injectable({ providedIn: 'root' })
export class BatchService {
  private readonly http = inject(HttpClient);

  getAll(
    page = 0,
    size = 20,
    status?: BatchStatus | '',
    supplierId?: number | null,
    warehouseId?: number | null,
    expiringSoon?: boolean,
    search?: string
  ): Observable<PageResponse<BatchDTO>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) params = params.set('status', status);
    if (supplierId) params = params.set('supplierId', supplierId);
    if (warehouseId) params = params.set('warehouseId', warehouseId);
    if (expiringSoon) params = params.set('expiringSoon', 'true');
    if (search && search.trim()) params = params.set('search', search.trim());
    return this.http.get<ApiResponse<PageResponse<BatchDTO>>>(BASE, { params })
      .pipe(map(r => r.data!));
  }

  getById(id: number): Observable<BatchDTO> {
    return this.http.get<ApiResponse<BatchDTO>>(`${BASE}/${id}`)
      .pipe(map(r => r.data!));
  }

  create(req: BatchCreateRequest): Observable<BatchDTO> {
    return this.http.post<ApiResponse<BatchDTO>>(BASE, req)
      .pipe(map(r => r.data!));
  }

  updateStatus(id: number, status: BatchStatus): Observable<BatchDTO> {
    return this.http.patch<ApiResponse<BatchDTO>>(`${BASE}/${id}/status`, { status })
      .pipe(map(r => r.data!));
  }
}
