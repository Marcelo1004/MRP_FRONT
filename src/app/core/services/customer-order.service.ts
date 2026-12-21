import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import {
  CustomerOrderDetailDTO,
  CustomerOrderStatus,
  CustomerOrderSummaryDTO,
  UpdateCustomerOrderStatusRequest,
} from '../../models/customer-order.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/customer-orders`;

@Injectable({ providedIn: 'root' })
export class CustomerOrderService {
  private readonly http = inject(HttpClient);

  getAll(
    page = 0,
    size = 20,
    status?: CustomerOrderStatus | '',
    search?: string
  ): Observable<PageResponse<CustomerOrderSummaryDTO>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) {
      params = params.set('status', status);
    }
    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http
      .get<ApiResponse<PageResponse<CustomerOrderSummaryDTO>>>(BASE, { params })
      .pipe(map(r => r.data!));
  }

  getById(id: number): Observable<CustomerOrderDetailDTO> {
    return this.http
      .get<ApiResponse<CustomerOrderDetailDTO>>(`${BASE}/${id}`)
      .pipe(map(r => r.data!));
  }

  updateStatus(
    id: number,
    req: UpdateCustomerOrderStatusRequest
  ): Observable<CustomerOrderDetailDTO> {
    return this.http
      .patch<ApiResponse<CustomerOrderDetailDTO>>(`${BASE}/${id}/status`, req)
      .pipe(map(r => r.data!));
  }

  reviewPayment(
    id: number,
    decision: 'APPROVE' | 'REJECT',
    note?: string
  ): Observable<CustomerOrderDetailDTO> {
    return this.http
      .patch<ApiResponse<CustomerOrderDetailDTO>>(`${BASE}/${id}/payment-review`, { decision, note })
      .pipe(map(r => r.data!));
  }

  confirmDelivery(id: number, note?: string): Observable<CustomerOrderDetailDTO> {
    return this.http
      .patch<ApiResponse<CustomerOrderDetailDTO>>(`${BASE}/${id}/confirm-delivery`, { note })
      .pipe(map(r => r.data!));
  }

  resolveDispute(
    id: number,
    resolutionType: 'EXCHANGE' | 'REFUND',
    notes?: string
  ): Observable<CustomerOrderDetailDTO> {
    return this.http
      .patch<ApiResponse<CustomerOrderDetailDTO>>(`${BASE}/${id}/resolve-dispute`, { resolutionType, notes })
      .pipe(map(r => r.data!));
  }

  downloadInvoicePdf(id: number): Observable<Blob> {
    return this.http.get(`${BASE}/${id}/invoice/pdf`, { responseType: 'blob' });
  }
}
