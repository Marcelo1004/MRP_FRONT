import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse } from '../../models/api.models';
import {
  TenantSettings,
  TenantSettingsUpdateRequest,
  TenantUnitOfMeasure,
  TenantUnitOfMeasureRequest
} from '../../models/tenant.models';
import { environment } from '../../../environments/environment';

const BASE_SETTINGS = `${environment.apiUrl}/tenant/settings`;
const BASE_UOM = `${environment.apiUrl}/tenant/units-of-measure`;

/**
 * Configuración de Tenant y Catálogo de Unidades de Medida.
 * Derivados automáticamente del JWT / SecurityContext en el backend.
 */
@Injectable({ providedIn: 'root' })
export class TenantService {
  private readonly http = inject(HttpClient);

  getSettings(): Observable<TenantSettings> {
    return this.http
      .get<ApiResponse<TenantSettings>>(BASE_SETTINGS)
      .pipe(map(r => r.data!));
  }

  updateSettings(req: TenantSettingsUpdateRequest): Observable<TenantSettings> {
    return this.http
      .put<ApiResponse<TenantSettings>>(BASE_SETTINGS, req)
      .pipe(map(r => r.data!));
  }

  getUnitsOfMeasure(): Observable<TenantUnitOfMeasure[]> {
    return this.http
      .get<ApiResponse<TenantUnitOfMeasure[]>>(BASE_UOM)
      .pipe(map(r => r.data ?? []));
  }

  createUnitOfMeasure(req: TenantUnitOfMeasureRequest): Observable<TenantUnitOfMeasure> {
    return this.http
      .post<ApiResponse<TenantUnitOfMeasure>>(BASE_UOM, req)
      .pipe(map(r => r.data!));
  }

  updateUnitOfMeasure(id: number, req: TenantUnitOfMeasureRequest): Observable<TenantUnitOfMeasure> {
    return this.http
      .put<ApiResponse<TenantUnitOfMeasure>>(`${BASE_UOM}/${id}`, req)
      .pipe(map(r => r.data!));
  }

  toggleUnitOfMeasureStatus(id: number): Observable<TenantUnitOfMeasure> {
    return this.http
      .patch<ApiResponse<TenantUnitOfMeasure>>(`${BASE_UOM}/${id}/toggle-status`, {})
      .pipe(map(r => r.data!));
  }

  exportTenantData(): Observable<any> {
    return this.http
      .get<ApiResponse<any>>(`${environment.apiUrl}/tenant/export`)
      .pipe(map(r => r.data!));
  }

  getPaymentConfig(): Observable<any> {
    return this.http
      .get<ApiResponse<any>>(`${BASE_SETTINGS}/payment-config`)
      .pipe(map(r => r.data!));
  }

  updatePaymentConfig(payload: {
    qrUrl?: string | null;
    cardAccount?: string | null;
    bankName?: string | null;
    accountNumber?: string | null;
    accountHolder?: string | null;
    instructions?: string | null;
    enabledMethods: string[];
  }): Observable<any> {
    return this.http
      .put<ApiResponse<any>>(`${BASE_SETTINGS}/payment-config`, payload)
      .pipe(map(r => r.data!));
  }

  uploadPaymentQr(file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http
      .post<ApiResponse<any>>(`${BASE_SETTINGS}/payment-qr`, formData)
      .pipe(map(r => r.data!));
  }
}
