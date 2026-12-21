import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import {
  UserResponseDTO,
  UserCreateRequest,
  UserUpdateRequest,
  PasswordResetRequest,
  ProfileUpdateRequest,
  ChangeOwnPasswordRequest,
} from '../../models/user.models';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/users`;

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  getMyProfile(): Observable<UserResponseDTO> {
    return this.http
      .get<ApiResponse<UserResponseDTO>>(`${BASE}/me`)
      .pipe(map(r => r.data!));
  }

  updateMyProfile(req: ProfileUpdateRequest): Observable<UserResponseDTO> {
    return this.http
      .put<ApiResponse<UserResponseDTO>>(`${BASE}/me`, req)
      .pipe(map(r => r.data!));
  }

  changeMyPassword(req: ChangeOwnPasswordRequest): Observable<void> {
    return this.http
      .patch<ApiResponse<void>>(`${BASE}/me/password`, req)
      .pipe(map(() => void 0));
  }

  uploadMyAvatar(file: File): Observable<UserResponseDTO> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http
      .post<ApiResponse<UserResponseDTO>>(`${BASE}/me/avatar`, formData)
      .pipe(map(r => r.data!));
  }

  getAll(page = 0, size = 20): Observable<PageResponse<UserResponseDTO>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http
      .get<ApiResponse<PageResponse<UserResponseDTO>>>(BASE, { params })
      .pipe(map(r => r.data!));
  }

  getById(id: number): Observable<UserResponseDTO> {
    return this.http
      .get<ApiResponse<UserResponseDTO>>(`${BASE}/${id}`)
      .pipe(map(r => r.data!));
  }

  create(req: UserCreateRequest): Observable<UserResponseDTO> {
    return this.http
      .post<ApiResponse<UserResponseDTO>>(BASE, req)
      .pipe(map(r => r.data!));
  }

  update(id: number, req: UserUpdateRequest): Observable<UserResponseDTO> {
    return this.http
      .put<ApiResponse<UserResponseDTO>>(`${BASE}/${id}`, req)
      .pipe(map(r => r.data!));
  }

  resetPassword(id: number, req: PasswordResetRequest): Observable<void> {
    return this.http
      .patch<ApiResponse<void>>(`${BASE}/${id}/password`, req)
      .pipe(map(() => void 0));
  }

  toggleStatus(id: number): Observable<UserResponseDTO> {
    return this.http
      .delete<ApiResponse<UserResponseDTO>>(`${BASE}/${id}`)
      .pipe(map(r => r.data!));
  }
}
