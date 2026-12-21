import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse } from '../../models/api.models';
import { PublicPlan } from '../../models/public.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/public/plans`;

@Injectable({ providedIn: 'root' })
export class PublicPlanService {
  private readonly http = inject(HttpClient);

  getPlans(): Observable<PublicPlan[]> {
    return this.http.get<ApiResponse<PublicPlan[]>>(BASE)
      .pipe(map(res => res.data || []));
  }
}
