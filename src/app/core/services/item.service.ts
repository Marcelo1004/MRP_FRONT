import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import { Item, CreateItemRequest, UpdateItemRequest, ItemType } from '../../models/item.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/items`;


@Injectable({ providedIn: 'root' })
export class ItemService {
  private readonly http = inject(HttpClient);

  getAll(page = 0, size = 20, itemType?: ItemType, search?: string, isActive?: boolean, supplierId?: number, uom?: string): Observable<PageResponse<Item>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (itemType) {
      params = params.set('itemType', itemType);
    }
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    if (isActive !== undefined && isActive !== null) {
      params = params.set('isActive', isActive);
    }
    if (supplierId) {
      params = params.set('supplierId', supplierId);
    }
    if (uom && uom.trim()) {
      params = params.set('uom', uom.trim());
    }
    return this.http.get<ApiResponse<PageResponse<Item>>>(BASE, { params })
      .pipe(map(r => r.data!));
  }

  getById(id: number): Observable<Item> {
    return this.http.get<ApiResponse<Item>>(`${BASE}/${id}`)
      .pipe(map(r => r.data!));
  }

  create(req: CreateItemRequest): Observable<Item> {
    return this.http.post<ApiResponse<Item>>(BASE, req)
      .pipe(map(r => r.data!));
  }

  update(id: number, req: UpdateItemRequest): Observable<Item> {
    return this.http.put<ApiResponse<Item>>(`${BASE}/${id}`, req)
      .pipe(map(r => r.data!));
  }

  toggleStatus(id: number): Observable<Item> {
    return this.http.patch<ApiResponse<Item>>(`${BASE}/${id}/toggle-status`, {})
      .pipe(map(r => r.data!));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${BASE}/${id}`)
      .pipe(map(() => void 0));
  }

  deactivate(id: number): Observable<void> {
    return this.delete(id);
  }

  uploadImage(id: number, file: File): Observable<Item> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ApiResponse<Item>>(`${BASE}/${id}/image`, formData)
      .pipe(map(r => r.data!));
  }

  deleteImage(id: number): Observable<Item> {
    return this.http.delete<ApiResponse<Item>>(`${BASE}/${id}/image`)
      .pipe(map(r => r.data!));
  }
}
