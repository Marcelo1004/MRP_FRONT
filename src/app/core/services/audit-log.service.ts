import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuditLogEntry, AuditLogFilter } from '../../models/audit-log.models';
import { ApiResponse, PageResponse } from '../../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class AuditLogService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getTenantAuditLogs(filter: AuditLogFilter): Observable<PageResponse<AuditLogEntry>> {
    const params = this.buildParams(filter);
    return this.http.get<ApiResponse<PageResponse<AuditLogEntry>>>(`${this.baseUrl}/audit-logs`, { params })
      .pipe(map(res => res.data!));
  }

  exportTenantAuditLogs(filter: AuditLogFilter): Observable<Blob> {
    const params = this.buildParams(filter);
    return this.http.get(`${this.baseUrl}/audit-logs/export`, {
      params,
      responseType: 'blob'
    });
  }

  getPlatformAuditLogs(filter: AuditLogFilter, orgId?: number): Observable<PageResponse<AuditLogEntry>> {
    let params = this.buildParams(filter);
    if (orgId) {
      params = params.set('organizationId', orgId.toString());
    }
    return this.http.get<ApiResponse<PageResponse<AuditLogEntry>>>(`${this.baseUrl}/platform/audit-logs`, { params })
      .pipe(map(res => res.data!));
  }

  exportPlatformAuditLogs(filter: AuditLogFilter, orgId?: number): Observable<Blob> {
    let params = this.buildParams(filter);
    if (orgId) {
      params = params.set('organizationId', orgId.toString());
    }
    return this.http.get(`${this.baseUrl}/platform/audit-logs/export`, {
      params,
      responseType: 'blob'
    });
  }

  private buildParams(filter: AuditLogFilter): HttpParams {
    let params = new HttpParams();
    if (filter.search) params = params.set('search', filter.search.trim());
    if (filter.username) params = params.set('username', filter.username.trim());
    if (filter.action && filter.action !== 'ALL') params = params.set('action', filter.action);
    if (filter.module && filter.module !== 'ALL') params = params.set('module', filter.module);
    if (filter.result && filter.result !== 'ALL') params = params.set('result', filter.result);
    if (filter.startDate) params = params.set('startDate', filter.startDate);
    if (filter.endDate) params = params.set('endDate', filter.endDate);
    if (filter.page !== undefined) params = params.set('page', filter.page.toString());
    if (filter.size !== undefined) params = params.set('size', filter.size.toString());
    return params;
  }
}
