import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BackupRecord, RestoreResponse } from '../../models/backup.models';
import { ApiResponse, PageResponse } from '../../models/api.models';

@Injectable({
  providedIn: 'root'
})
export class BackupService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/platform/backups`;

  getBackups(page = 0, size = 20): Observable<PageResponse<BackupRecord>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<ApiResponse<PageResponse<BackupRecord>>>(this.baseUrl, { params })
      .pipe(map(res => res.data!));
  }

  triggerManualBackup(): Observable<BackupRecord> {
    return this.http.post<ApiResponse<BackupRecord>>(this.baseUrl, {})
      .pipe(map(res => res.data!));
  }

  restoreBackup(backupId: number, confirmation: string): Observable<RestoreResponse> {
    return this.http.post<ApiResponse<RestoreResponse>>(`${this.baseUrl}/${backupId}/restore`, {
      confirmation
    }).pipe(map(res => res.data!));
  }
}
