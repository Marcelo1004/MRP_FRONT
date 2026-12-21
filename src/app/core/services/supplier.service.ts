import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import { Supplier, CreateSupplierRequest, UpdateSupplierRequest } from '../../models/supplier.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/suppliers`;


@Injectable({ providedIn: 'root' })
export class SupplierService {
  private readonly http = inject(HttpClient);

  getAll(page = 0, size = 20, search?: string): Observable<PageResponse<Supplier>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<ApiResponse<PageResponse<Supplier>>>(BASE, { params })
      .pipe(map(r => r.data!));
  }

  getById(id: number): Observable<Supplier> {
    return this.http.get<ApiResponse<Supplier>>(`${BASE}/${id}`)
      .pipe(map(r => r.data!));
  }

  create(req: CreateSupplierRequest): Observable<Supplier> {
    return this.http.post<ApiResponse<Supplier>>(BASE, req)
      .pipe(map(r => r.data!));
  }

  update(id: number, req: UpdateSupplierRequest): Observable<Supplier> {
    return this.http.put<ApiResponse<Supplier>>(`${BASE}/${id}`, req)
      .pipe(map(r => r.data!));
  }

  toggleStatus(id: number): Observable<Supplier> {
    return this.http.patch<ApiResponse<Supplier>>(`${BASE}/${id}/toggle-status`, {})
      .pipe(map(r => r.data!));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${BASE}/${id}`)
      .pipe(map(() => void 0));
  }

  deactivate(id: number): Observable<void> {
    return this.delete(id);
  }
}
