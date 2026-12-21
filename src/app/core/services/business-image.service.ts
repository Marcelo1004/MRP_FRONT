import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../models/api.models';

export interface BusinessImageUploadResponse {
  url: string;
}

@Injectable({
  providedIn: 'root'
})
export class BusinessImageService {
  private readonly http = inject(HttpClient);
  private readonly uploadUrl = `${environment.apiUrl}/public/business-images`;

  uploadImage(file: File, type: 'LOGO' | 'BANNER'): Observable<string> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    return this.http.post<ApiResponse<BusinessImageUploadResponse>>(this.uploadUrl, formData).pipe(
      map(res => {
        if (!res.success || !res.data?.url) {
          throw new Error(res.error?.message || 'Error al subir la imagen comercial');
        }
        return res.data.url;
      })
    );
  }
}

