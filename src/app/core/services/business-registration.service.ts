import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse } from '../../models/api.models';
import { BusinessRegistrationRequest, BusinessRegistrationResponse } from '../../models/public.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/public/organizations/register`;

@Injectable({ providedIn: 'root' })
export class BusinessRegistrationService {
  private readonly http = inject(HttpClient);

  register(req: BusinessRegistrationRequest): Observable<BusinessRegistrationResponse> {
    return this.http.post<ApiResponse<BusinessRegistrationResponse>>(BASE, req)
      .pipe(map(res => res.data!));
  }
}
