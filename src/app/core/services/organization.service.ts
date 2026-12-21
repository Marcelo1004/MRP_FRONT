import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse } from '../../models/api.models';
import {
  OrganizationUsageResponse,
  PlanChangeRequest,
  PlanChangeResponse,
  SubscriptionHistory
} from '../../models/organization.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/organizations`;

/**
 * Organización actual, plan, consumo, cambio de plan e historial de suscripciones.
 * El tenant se deriva del JWT en backend.
 */
@Injectable({ providedIn: 'root' })
export class OrganizationService {
  private readonly http = inject(HttpClient);

  getCurrent(): Observable<OrganizationUsageResponse> {
    return this.http
      .get<ApiResponse<OrganizationUsageResponse>>(`${BASE}/current`)
      .pipe(map(r => r.data!));
  }

  changePlan(planCode: string, billingPeriodUnit?: 'DAYS' | 'MONTHS' | 'YEARS', billingPeriodQuantity?: number, priceOptionId?: number): Observable<PlanChangeResponse> {
    const payload: PlanChangeRequest = {
      planCode,
      billingPeriodUnit,
      billingPeriodQuantity,
      priceOptionId
    };
    return this.http
      .patch<ApiResponse<PlanChangeResponse>>(`${BASE}/current/plan`, payload)
      .pipe(map(r => r.data!));
  }

  getSubscriptions(): Observable<SubscriptionHistory[]> {
    return this.http
      .get<ApiResponse<SubscriptionHistory[]>>(`${BASE}/current/subscriptions`)
      .pipe(map(r => r.data ?? []));
  }
}
