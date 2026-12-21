import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import { BusinessPublic, PublicProduct, StorePaymentConfig } from '../../models/public.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/public/businesses`;

@Injectable({ providedIn: 'root' })
export class PublicBusinessService {
  private readonly http = inject(HttpClient);

  getBusinesses(
    search?: string,
    category?: string,
    page = 0,
    size = 12,
    sortBy?: string
  ): Observable<PageResponse<BusinessPublic>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    if (category && category.trim() && category !== 'Todos') {
      params = params.set('category', category.trim());
    }
    if (sortBy && sortBy.trim()) {
      params = params.set('sortBy', sortBy.trim());
    }
    return this.http.get<ApiResponse<PageResponse<BusinessPublic>>>(BASE, { params })
      .pipe(map(res => res.data!));
  }

  registerClientGlobal(
    payload: {
      firstName: string;
      lastName: string;
      username: string;
      email: string;
      password: string;
      phone?: string;
      address?: string;
      city?: string;
      documentId?: string;
    }
  ): Observable<any> {
    return this.http.post<ApiResponse<any>>(`${environment.apiUrl}/auth/register-client`, payload)
      .pipe(map(res => res.data!));
  }

  registerClient(
    organizationCode: string,
    payload: { firstName: string; lastName: string; username: string; email: string; password: string; phone?: string }
  ): Observable<any> {
    return this.http.post<ApiResponse<any>>(`${BASE}/${organizationCode}/register-client`, payload)
      .pipe(map(res => res.data!));
  }

  getBusinessByCode(organizationCode: string): Observable<BusinessPublic> {
    return this.http.get<ApiResponse<BusinessPublic>>(`${BASE}/${organizationCode}`)
      .pipe(map(res => res.data!));
  }

  getPaymentConfig(organizationCode: string): Observable<StorePaymentConfig> {
    return this.http.get<ApiResponse<StorePaymentConfig>>(`${BASE}/${organizationCode}/payment-config`)
      .pipe(map(res => res.data!));
  }

  getBusinessCatalog(organizationCode: string, search?: string, page = 0, size = 20): Observable<PageResponse<PublicProduct>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<ApiResponse<PageResponse<PublicProduct>>>(`${BASE}/${organizationCode}/catalog`, { params })
      .pipe(map(res => res.data!));
  }

  getProductDetail(organizationCode: string, itemUuid: string): Observable<PublicProduct> {
    return this.http.get<ApiResponse<PublicProduct>>(`${BASE}/${organizationCode}/catalog/${itemUuid}`)
      .pipe(map(res => res.data!));
  }
}
