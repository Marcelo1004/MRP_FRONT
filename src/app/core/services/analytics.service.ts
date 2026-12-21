import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BiOverview,
  BiInventoryKpi,
  BiProductionKpi,
  BiOrdersKpi,
  BiOperationsKpi,
  QbeEntityMetadata,
  QbeQueryRequest,
  QbePageResult,
  SavedQuery,
  SaveQueryRequest,
  AiQueryRequest,
  AiQueryResponse,
  AiStatus,
} from '../../models/analytics.models';

interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: { code: string; message: string };
  timestamp?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AnalyticsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/analytics`;

  private unwrap<T>(res: ApiResponse<T> | null | undefined): T {
    if (!res || res.success === false || res.data === undefined || res.data === null) {
      throw new Error(res?.error?.message || 'Respuesta inválida o vacía del servidor.');
    }
    return res.data;
  }

  // ── 1. BUSINESS INTELLIGENCE (BI) ──────────────────────────────────────────
  getOverview(range: string = '30d'): Observable<BiOverview> {
    const params = new HttpParams().set('range', range);
    return this.http
      .get<ApiResponse<BiOverview>>(`${this.baseUrl}/overview`, { params })
      .pipe(map(res => this.unwrap(res)));
  }

  getInventoryMetrics(): Observable<BiInventoryKpi> {
    return this.http
      .get<ApiResponse<BiInventoryKpi>>(`${this.baseUrl}/inventory`)
      .pipe(map(res => this.unwrap(res)));
  }

  getProductionMetrics(): Observable<BiProductionKpi> {
    return this.http
      .get<ApiResponse<BiProductionKpi>>(`${this.baseUrl}/production`)
      .pipe(map(res => this.unwrap(res)));
  }

  getOrdersMetrics(range: string = '30d'): Observable<BiOrdersKpi> {
    const params = new HttpParams().set('range', range);
    return this.http
      .get<ApiResponse<BiOrdersKpi>>(`${this.baseUrl}/orders`, { params })
      .pipe(map(res => this.unwrap(res)));
  }

  getOperationsMetrics(range: string = '30d'): Observable<BiOperationsKpi> {
    const params = new HttpParams().set('range', range);
    return this.http
      .get<ApiResponse<BiOperationsKpi>>(`${this.baseUrl}/operations`, { params })
      .pipe(map(res => this.unwrap(res)));
  }

  // ── 2. QUERY BY EXAMPLE (QBE) ──────────────────────────────────────────────
  getQbeMetadata(): Observable<QbeEntityMetadata[]> {
    return this.http
      .get<ApiResponse<QbeEntityMetadata[]>>(`${this.baseUrl}/qbe/metadata`)
      .pipe(map(res => this.unwrap(res)));
  }

  executeQbeQuery(request: QbeQueryRequest): Observable<QbePageResult> {
    return this.http
      .post<ApiResponse<QbePageResult>>(`${this.baseUrl}/qbe/query`, request)
      .pipe(map(res => this.unwrap(res)));
  }

  listSavedQueries(): Observable<SavedQuery[]> {
    return this.http
      .get<ApiResponse<SavedQuery[]>>(`${this.baseUrl}/qbe/saved-queries`)
      .pipe(map(res => this.unwrap(res)));
  }

  saveQuery(request: SaveQueryRequest): Observable<SavedQuery> {
    return this.http
      .post<ApiResponse<SavedQuery>>(`${this.baseUrl}/qbe/saved-queries`, request)
      .pipe(map(res => this.unwrap(res)));
  }

  deleteSavedQuery(id: number): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(`${this.baseUrl}/qbe/saved-queries/${id}`)
      .pipe(map(() => void 0));
  }

  // ── 3. ASISTENTE INTELIGENTE (IA) ──────────────────────────────────────────
  askAssistant(request: AiQueryRequest): Observable<AiQueryResponse> {
    return this.http
      .post<ApiResponse<AiQueryResponse>>(`${this.baseUrl}/ai/query`, request)
      .pipe(map(res => this.unwrap(res)));
  }

  getAiStatus(): Observable<AiStatus> {
    return this.http
      .get<ApiResponse<AiStatus>>(`${this.baseUrl}/ai/status`)
      .pipe(map(res => this.unwrap(res)));
  }
}
