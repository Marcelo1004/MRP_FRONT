import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import {
  BomCreateRequest,
  BomResponseDTO,
} from '../../models/bom.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/boms`;

@Injectable({ providedIn: 'root' })
export class BomService {
  private readonly http = inject(HttpClient);

  getAll(page = 0, size = 20, finishedItemId?: number): Observable<PageResponse<BomResponseDTO>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (finishedItemId) {
      params = params.set('finishedItemId', finishedItemId);
    }
    return this.http.get<ApiResponse<PageResponse<BomResponseDTO>>>(BASE, { params })
      .pipe(map(r => r.data!));
  }

  getById(id: number): Observable<BomResponseDTO> {
    return this.http.get<ApiResponse<BomResponseDTO>>(`${BASE}/${id}`)
      .pipe(map(r => r.data!));
  }

  getByProduct(finishedItemId: number): Observable<BomResponseDTO> {
    return this.http.get<ApiResponse<BomResponseDTO>>(`${BASE}/by-product/${finishedItemId}`)
      .pipe(map(r => r.data!));
  }

  create(req: BomCreateRequest): Observable<BomResponseDTO> {
    return this.http.post<ApiResponse<BomResponseDTO>>(BASE, req)
      .pipe(map(r => r.data!));
  }

  update(id: number, req: BomCreateRequest): Observable<BomResponseDTO> {
    return this.http.put<ApiResponse<BomResponseDTO>>(`${BASE}/${id}`, req)
      .pipe(map(r => r.data!));
  }

  deactivate(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${BASE}/${id}`)
      .pipe(map(() => void 0));
  }

  toggleStatus(id: number): Observable<void> {
    return this.http.patch<ApiResponse<void>>(`${BASE}/${id}/toggle-status`, {})
      .pipe(map(() => void 0));
  }
}

