import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiResponse, PageResponse } from '../../models/api.models';
import { environment } from '../../../environments/environment';

export interface TenantBackupItem {
  id: number;
  uuid: string;
  type: 'MANUAL' | 'AUTOMATIC' | 'PRE_RESTORE' | 'BEFORE_RESTORE' | string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'CORRUPTED';
  startedAt: string;
  completedAt?: string;
  sizeBytes?: number;
  checksumSha256?: string;
  requestedBy: string;
  errorMessage?: string;
  createdAt: string;
  organizationId: number;
  schemaVersion: string;
  filename: string;
}

@Injectable({ providedIn: 'root' })
export class TenantBackupService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tenant/backups`;

  getBackups(page: number = 0, size: number = 20): Observable<PageResponse<TenantBackupItem>> {
    return this.http
      .get<ApiResponse<PageResponse<TenantBackupItem>>>(`${this.baseUrl}?page=${page}&size=${size}`)
      .pipe(map(res => res.data!));
  }

  createBackup(): Observable<TenantBackupItem> {
    return this.http
      .post<ApiResponse<TenantBackupItem>>(this.baseUrl, {})
      .pipe(map(res => res.data!));
  }

  downloadBackup(id: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/download`, {
      responseType: 'blob',
    });
  }

  restoreBackup(id: number, confirmation: string = 'RESTORE'): Observable<any> {
    return this.http
      .post<ApiResponse<any>>(`${this.baseUrl}/${id}/restore`, { confirmation })
      .pipe(map(res => res.data));
  }
}

