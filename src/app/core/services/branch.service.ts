import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse } from '../../models/api.models';
import { BranchRequest, BranchResponse } from '../../models/organization.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/branches`;

/**
 * Gestión de Sucursales.
 * El tenant se resuelve en backend desde el JWT; nunca se envía organizationId.
 */
@Injectable({ providedIn: 'root' })
export class BranchService {
  private readonly http = inject(HttpClient);

  getAll(includeInactive = false): Observable<BranchResponse[]> {
    const params = new HttpParams().set('includeInactive', includeInactive);
    return this.http
      .get<ApiResponse<BranchResponse[]>>(BASE, { params })
      .pipe(map(r => r.data || []));
  }

  getById(id: number): Observable<BranchResponse> {
    return this.http
      .get<ApiResponse<BranchResponse>>(`${BASE}/${id}`)
      .pipe(map(r => r.data!));
  }

  create(req: BranchRequest): Observable<BranchResponse> {
    return this.http
      .post<ApiResponse<BranchResponse>>(BASE, req)
      .pipe(map(r => r.data!));
  }

  update(id: number, req: BranchRequest): Observable<BranchResponse> {
    return this.http
      .put<ApiResponse<BranchResponse>>(`${BASE}/${id}`, req)
      .pipe(map(r => r.data!));
  }

  toggleStatus(id: number): Observable<BranchResponse> {
    return this.http
      .patch<ApiResponse<BranchResponse>>(`${BASE}/${id}/toggle-status`, {})
      .pipe(map(r => r.data!));
  }
}
