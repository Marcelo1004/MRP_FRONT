import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import {
  MrpCalculationRequestDTO,
  MrpCalculationResultDTO,
  MrpRunCreateDTO,
  MrpRunListDTO,
  MrpRunResponseDTO,
} from '../../models/mrp.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/mrp`;


@Injectable({ providedIn: 'root' })
export class MrpService {
  private readonly http = inject(HttpClient);

  getAll(page = 0, size = 20): Observable<PageResponse<MrpRunListDTO>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<ApiResponse<PageResponse<MrpRunListDTO>>>(`${BASE}/runs`, { params })
      .pipe(map(r => r.data!));
  }

  getById(id: number): Observable<MrpRunResponseDTO> {
    return this.http.get<ApiResponse<MrpRunResponseDTO>>(`${BASE}/runs/${id}`)
      .pipe(map(r => r.data!));
  }

  simulate(req: MrpCalculationRequestDTO): Observable<MrpCalculationResultDTO> {
    return this.http.post<ApiResponse<MrpCalculationResultDTO>>(`${BASE}/calculate`, req)
      .pipe(map(r => r.data!));
  }

  createRun(req: MrpRunCreateDTO): Observable<MrpRunResponseDTO> {
    return this.http.post<ApiResponse<MrpRunResponseDTO>>(`${BASE}/runs`, req)
      .pipe(map(r => r.data!));
  }

  executeFromMps(mpsId: number): Observable<MrpRunResponseDTO[]> {
    return this.http.post<ApiResponse<MrpRunResponseDTO[]>>(`${BASE}/runs/from-mps/${mpsId}`, {})
      .pipe(map(r => r.data || []));
  }

  updateStatus(id: number, status: string, notes?: string): Observable<MrpRunResponseDTO> {
    return this.http.patch<ApiResponse<MrpRunResponseDTO>>(`${BASE}/runs/${id}/status`, { status, notes })
      .pipe(map(r => r.data!));
  }

  confirmRun(id: number): Observable<MrpRunResponseDTO> {
    return this.http.post<ApiResponse<MrpRunResponseDTO>>(`${BASE}/runs/${id}/confirm`, {})
      .pipe(map(r => r.data!));
  }

  cancelRun(id: number): Observable<MrpRunResponseDTO> {
    return this.http.post<ApiResponse<MrpRunResponseDTO>>(`${BASE}/runs/${id}/cancel`, {})
      .pipe(map(r => r.data!));
  }
}
