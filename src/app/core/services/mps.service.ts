import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import { MpsCreateRequest, MpsResponseDTO } from '../../models/mps.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/mps`;

@Injectable({ providedIn: 'root' })
export class MpsService {
  private readonly http = inject(HttpClient);

  getAll(page = 0, size = 20): Observable<PageResponse<MpsResponseDTO>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<ApiResponse<PageResponse<MpsResponseDTO>>>(BASE, { params })
      .pipe(map(r => r.data!));
  }

  getById(id: number): Observable<MpsResponseDTO> {
    return this.http.get<ApiResponse<MpsResponseDTO>>(`${BASE}/${id}`)
      .pipe(map(r => r.data!));
  }

  create(req: MpsCreateRequest): Observable<MpsResponseDTO> {
    return this.http.post<ApiResponse<MpsResponseDTO>>(BASE, req)
      .pipe(map(r => r.data!));
  }

  update(id: number, req: MpsCreateRequest): Observable<MpsResponseDTO> {
    return this.http.put<ApiResponse<MpsResponseDTO>>(`${BASE}/${id}`, req)
      .pipe(map(r => r.data!));
  }

  close(id: number): Observable<MpsResponseDTO> {
    return this.http.delete<ApiResponse<MpsResponseDTO>>(`${BASE}/${id}`)
      .pipe(map(r => r.data!));
  }
}
