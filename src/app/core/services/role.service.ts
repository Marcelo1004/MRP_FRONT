import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse } from '../../models/api.models';
import {
  RoleResponse,
  RoleCreateRequest,
  RoleUpdateRequest,
  RolePermissionsResponse,
  RolePermissionsUpdateRequest,
} from '../../models/permission.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/roles`;

@Injectable({ providedIn: 'root' })
export class RoleService {
  private readonly http = inject(HttpClient);

  getRoles(): Observable<RoleResponse[]> {
    return this.http
      .get<ApiResponse<RoleResponse[]>>(BASE)
      .pipe(map(r => r.data ?? []));
  }

  getRoleById(roleId: number): Observable<RoleResponse> {
    return this.http
      .get<ApiResponse<RoleResponse>>(`${BASE}/${roleId}`)
      .pipe(map(r => r.data!));
  }

  createRole(req: RoleCreateRequest): Observable<RoleResponse> {
    return this.http
      .post<ApiResponse<RoleResponse>>(BASE, req)
      .pipe(map(r => r.data!));
  }

  updateRole(roleId: number, req: RoleUpdateRequest): Observable<RoleResponse> {
    return this.http
      .put<ApiResponse<RoleResponse>>(`${BASE}/${roleId}`, req)
      .pipe(map(r => r.data!));
  }

  deleteRole(roleId: number): Observable<void> {
    return this.http
      .delete<ApiResponse<void>>(`${BASE}/${roleId}`)
      .pipe(map(() => void 0));
  }

  getRolePermissions(roleId: number): Observable<RolePermissionsResponse> {
    return this.http
      .get<ApiResponse<RolePermissionsResponse>>(`${BASE}/${roleId}/permissions`)
      .pipe(map(r => r.data!));
  }

  updateRolePermissions(roleId: number, req: RolePermissionsUpdateRequest): Observable<RolePermissionsResponse> {
    return this.http
      .put<ApiResponse<RolePermissionsResponse>>(`${BASE}/${roleId}/permissions`, req)
      .pipe(map(r => r.data!));
  }
}
