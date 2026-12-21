import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import {
  InventoryStock,
  InventoryMovement,
  Warehouse,
  WarehouseRequest,
  MovementRequest,
} from '../../models/inventory.models';
import { environment } from '../../../environments/environment';

const BASE = environment.apiUrl;


@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly http = inject(HttpClient);

  // ── Warehouses ─────────────────────────────────────────────────
  getWarehouses(includeInactive = false): Observable<Warehouse[]> {
    const params = new HttpParams().set('includeInactive', includeInactive);
    return this.http.get<ApiResponse<Warehouse[]>>(`${BASE}/warehouses`, { params })
      .pipe(map(r => r.data || []));
  }

  /** branchId obligatorio. organizationId nunca se envía (lo resuelve el backend). */
  createWarehouse(req: WarehouseRequest): Observable<Warehouse> {
    return this.http.post<ApiResponse<Warehouse>>(`${BASE}/warehouses`, req)
      .pipe(map(r => r.data!));
  }

  updateWarehouse(id: number, req: WarehouseRequest): Observable<Warehouse> {
    return this.http.put<ApiResponse<Warehouse>>(`${BASE}/warehouses/${id}`, req)
      .pipe(map(r => r.data!));
  }

  toggleWarehouseStatus(id: number): Observable<Warehouse> {
    return this.http.patch<ApiResponse<Warehouse>>(`${BASE}/warehouses/${id}/toggle-status`, {})
      .pipe(map(r => r.data!));
  }

  // ── Stock ──────────────────────────────────────────────────────
  getStock(warehouseId?: number, page = 0, size = 30, criticalOnly = false): Observable<PageResponse<InventoryStock>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (warehouseId !== undefined && warehouseId !== null) {
      params = params.set('warehouseId', warehouseId);
    }
    if (criticalOnly) {
      params = params.set('criticalOnly', 'true');
    }
    return this.http.get<ApiResponse<PageResponse<InventoryStock>>>(`${BASE}/inventory/stock`, { params })
      .pipe(map(r => r.data!));
  }

  // ── Movements (Kardex) ─────────────────────────────────────────
  getMovements(itemId?: number, warehouseId?: number, page = 0, size = 30): Observable<PageResponse<InventoryMovement>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (itemId !== undefined && itemId !== null) {
      params = params.set('itemId', itemId);
    }
    if (warehouseId !== undefined && warehouseId !== null) {
      params = params.set('warehouseId', warehouseId);
    }
    return this.http.get<ApiResponse<PageResponse<InventoryMovement>>>(`${BASE}/inventory/movements`, { params })
      .pipe(map(r => r.data!));
  }

  // ── Register Movement / Adjust Stock ───────────────────────────
  createMovement(req: MovementRequest): Observable<InventoryMovement> {
    return this.http.post<ApiResponse<InventoryMovement>>(`${BASE}/inventory/movements`, req)
      .pipe(map(r => r.data!));
  }

  adjust(req: MovementRequest): Observable<InventoryMovement> {
    return this.createMovement(req);
  }
}
