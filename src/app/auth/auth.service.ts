import { inject, Injectable, signal, computed } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap, map, catchError, switchMap, finalize } from 'rxjs/operators';
import { Observable, of, forkJoin } from 'rxjs';
import { ApiResponse } from '../models/api.models';
import {
  LoginRequest,
  LoginResponse,
  UserInfo,
  RegisterRequest,
  SelectOrganizationRequest,
  RegisterOrganizationRequest,
  StoreMembershipItemDTO,
} from '../models/auth.models';
import { AccessLevel, UserEffectivePermissions } from '../models/permission.models';
import { environment } from '../../environments/environment';
import { ThemeService, DEFAULT_PREFERENCES } from '../core/services/theme.service';

const TOKEN_KEY       = 'mrp_token';
const USER_KEY        = 'mrp_user_info';
const PERMISSIONS_KEY = 'mrp_permissions';
const ACTIONS_KEY     = 'mrp_actions';
const STORE_KEY       = 'mrp_current_store';
const STORES_KEY      = 'mrp_available_stores';
const API_BASE        = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http   = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly themeService = inject(ThemeService);

  // ── State Signals ──────────────────────────────────────────────
  private readonly _token           = signal<string | null>(this.loadToken());
  private readonly _userInfo        = signal<UserInfo | null>(this.loadUserInfo());
  private readonly _permissions     = signal<Record<string, AccessLevel>>(this.loadStoredPermissions());
  private readonly _actions         = signal<Record<string, string[]>>(this.loadStoredActions());
  private readonly _currentStore    = signal<StoreMembershipItemDTO | null>(this.loadCurrentStore());
  private readonly _availableStores = signal<StoreMembershipItemDTO[]>(this.loadAvailableStores());

  readonly isSwitchingStore = signal<boolean>(false);

  readonly token           = this._token.asReadonly();
  readonly currentUser     = this._userInfo.asReadonly();
  readonly permissions     = this._permissions.asReadonly();
  readonly actions         = this._actions.asReadonly();
  readonly currentStore    = this._currentStore.asReadonly();
  readonly availableStores = this._availableStores.asReadonly();

  readonly isLoggedIn  = computed(() => !!this._token());
  readonly isAdmin     = computed(() =>
    this._userInfo()?.roles.includes('ROLE_ADMIN') ?? false
  );
  readonly isClient    = computed(() =>
    this._userInfo()?.roles.includes('ROLE_CLIENT') ?? false
  );
  readonly isSuperAdmin = computed(() =>
    this._userInfo()?.roles.includes('ROLE_SUPERADMIN') ?? false
  );
  readonly isModerator = computed(() =>
    this._userInfo()?.roles.includes('ROLE_MODERATOR') ?? false
  );
  readonly isPlatformUser = computed(() =>
    this.isSuperAdmin() || this.isModerator()
  );

  constructor() {
    if (this.isLoggedIn()) {
      queueMicrotask(() => {
        this.loadEffectivePermissions().subscribe({ error: () => {} });
        if (!this.isPlatformUser()) {
          this.getMyOrganizations().subscribe({ error: () => {} });
        }
        this.themeService.loadPreferences(
          this._userInfo()?.userId,
          this._currentStore()?.organizationId,
          this._currentStore()?.organizationCode || this._currentStore()?.organizationName
        ).subscribe({ error: () => {} });
      });
    }
  }

  hasAnyRole(roles: string[]): boolean {
    const userRoles = this._userInfo()?.roles ?? [];
    return roles.some(role => userRoles.includes(role));
  }

  can(module: string, action: string): boolean {
    if (this.isPlatformUser()) return false;
    if (this.isAdmin()) return true;
    const actList = this._actions()[module];
    if (actList && actList.includes(action)) {
      return true;
    }
    // Fallback with AccessLevel
    const level = this.getAccess(module);
    if (level === 'WRITE') return true;
    if (level === 'READ' && action === 'VIEW') return true;
    return false;
  }

  canRead(module: string): boolean {
    if (this.isPlatformUser()) return false;
    return this.can(module, 'VIEW');
  }

  canWrite(module: string): boolean {
    if (this.isPlatformUser()) return false;
    if (this.isAdmin()) return true;
    const access = this._permissions()[module];
    if (access) {
      return access === 'WRITE';
    }
    return false;
  }

  getAccess(module: string): AccessLevel {
    if (this.isPlatformUser()) return 'HIDDEN';
    const access = this._permissions()[module];
    if (access) return access;
    return this.isAdmin() ? 'WRITE' : 'HIDDEN';
  }

  loadEffectivePermissions(): Observable<Record<string, AccessLevel>> {
    return this.http
      .get<ApiResponse<UserEffectivePermissions>>(`${API_BASE}/auth/me/permissions`)
      .pipe(
        map(res => {
          const mapResult: Record<string, AccessLevel> = {};
          const actionsResult: Record<string, string[]> = {};
          const perms = res.data?.permissions;
          if (Array.isArray(perms)) {
            for (const p of perms) {
              if (p && p.module && p.access) {
                mapResult[p.module] = p.access as AccessLevel;
                if (p.actions && Array.isArray(p.actions)) {
                  actionsResult[p.module] = p.actions;
                }
              }
            }
          } else if (perms && typeof perms === 'object') {
            Object.assign(mapResult, perms);
          }
          this._actions.set(actionsResult);
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(ACTIONS_KEY, JSON.stringify(actionsResult));
          }
          return mapResult;
        }),
        tap(perms => {
          this._permissions.set(perms);
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(PERMISSIONS_KEY, JSON.stringify(perms));
          }
        }),
        catchError(() => {
          return of(this._permissions());
        })
      );
  }

  // ── Public API ─────────────────────────────────────────────────
  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<ApiResponse<LoginResponse>>(`${API_BASE}/auth/login`, credentials)
      .pipe(
        map(res => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message ?? 'Error de autenticación');
          }
          return res.data;
        }),
        tap(data => {
          if (!data.requiresStoreSelection && data.accessToken) {
            this.setSession(data);
            this.loadEffectivePermissions().subscribe({ error: () => {} });
            this.getMyOrganizations().subscribe({ error: () => {} });
          }
        })
      );
  }

  register(req: RegisterRequest): Observable<LoginResponse> {
    return this.http
      .post<ApiResponse<LoginResponse>>(`${API_BASE}/auth/register`, req)
      .pipe(
        map(res => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message ?? 'Error en el registro');
          }
          return res.data;
        }),
        tap(data => {
          if (data.accessToken) {
            this.setSession(data);
            this.loadEffectivePermissions().subscribe({ error: () => {} });
            this.getMyOrganizations().subscribe({ error: () => {} });
          }
        })
      );
  }

  selectOrganization(req: SelectOrganizationRequest, selectionToken?: string): Observable<LoginResponse> {
    let headers = new HttpHeaders();
    if (selectionToken) {
      headers = headers.set('Authorization', `Bearer ${selectionToken}`);
    }
    return this.http
      .post<ApiResponse<LoginResponse>>(`${API_BASE}/auth/select-organization`, req, { headers })
      .pipe(
        map(res => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message ?? 'Error al seleccionar tienda');
          }
          return res.data;
        }),
        tap(data => {
          if (data.accessToken) {
            this.setSession(data);
            this.loadEffectivePermissions().subscribe({ error: () => {} });
            this.getMyOrganizations().subscribe({ error: () => {} });
          }
        })
      );
  }

  switchOrganization(req: SelectOrganizationRequest): Observable<LoginResponse> {
    this.isSwitchingStore.set(true);
    return this.http
      .post<ApiResponse<LoginResponse>>(`${API_BASE}/auth/switch-organization`, req)
      .pipe(
        map(res => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message ?? 'Error al cambiar de tienda');
          }
          return res.data;
        }),
        tap(data => {
          if (data.accessToken) {
            this.setSession(data, false);
          }
        }),
        switchMap(data => {
          const uid = this._userInfo()?.userId;
          const targetOrgId = req.organizationId;
          const targetOrgCode = this._currentStore()?.organizationCode || this._currentStore()?.organizationName;

          this.themeService.prepareStoreSwitch(uid, targetOrgId, targetOrgCode);

          return forkJoin({
            perms: this.loadEffectivePermissions().pipe(catchError(() => of({}))),
            stores: this.getMyOrganizations().pipe(catchError(() => of([]))),
            prefs: this.themeService.loadPreferences(uid, targetOrgId, targetOrgCode).pipe(catchError(() => of(DEFAULT_PREFERENCES)))
          }).pipe(
            map(() => data)
          );
        }),
        finalize(() => {
          this.isSwitchingStore.set(false);
        })
      );
  }

  getMyOrganizations(): Observable<StoreMembershipItemDTO[]> {
    return this.http
      .get<ApiResponse<StoreMembershipItemDTO[]>>(`${API_BASE}/auth/my-organizations`)
      .pipe(
        map(res => res.data || []),
        tap(stores => {
          this._availableStores.set(stores);
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(STORES_KEY, JSON.stringify(stores));
          }
          // Update current store reference
          const currentTokenStoreId = this._userInfo()?.organizationId;
          const found = stores.find(s => s.organizationId === currentTokenStoreId) || stores[0] || null;
          if (found) {
            this._currentStore.set(found);
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(STORE_KEY, JSON.stringify(found));
            }
          }
        }),
        catchError(() => of([]))
      );
  }

  registerOrganization(req: RegisterOrganizationRequest): Observable<StoreMembershipItemDTO> {
    return this.http
      .post<ApiResponse<StoreMembershipItemDTO>>(`${API_BASE}/auth/register-organization`, req)
      .pipe(
        map(res => {
          if (!res.success || !res.data) {
            throw new Error(res.error?.message ?? 'Error al registrar nueva tienda');
          }
          return res.data;
        }),
        tap(newStore => {
          const currentList = this._availableStores();
          const updated = [...currentList, newStore];
          this._availableStores.set(updated);
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(STORES_KEY, JSON.stringify(updated));
          }
        })
      );
  }

  logout(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(PERMISSIONS_KEY);
      localStorage.removeItem(ACTIONS_KEY);
      localStorage.removeItem(STORE_KEY);
      localStorage.removeItem(STORES_KEY);
    }
    this._token.set(null);
    this._userInfo.set(null);
    this._permissions.set({});
    this._actions.set({});
    this._currentStore.set(null);
    this._availableStores.set([]);
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return this._token();
  }

  updateCurrentUserProfile(fullName: string, email?: string): void {
    this.updateCurrentUserProfilePatch({
      fullName: fullName.trim(),
      ...(email ? { email: email.trim() } : {}),
    });
  }

  updateCurrentUserProfilePatch(patch: Partial<UserInfo>): void {
    const current = this._userInfo();
    if (current) {
      const updated: UserInfo = { ...current, ...patch };
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(USER_KEY, JSON.stringify(updated));
      }
      this._userInfo.set(updated);
    }
  }

  refreshCurrentStore(patch: Partial<StoreMembershipItemDTO>): void {
    const cur = this._currentStore();
    if (cur) {
      const updated = { ...cur, ...patch };
      this._currentStore.set(updated);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORE_KEY, JSON.stringify(updated));
      }
    }
    const user = this._userInfo();
    if (user) {
      const updatedUser = {
        ...user,
        ...(patch.organizationName ? { organizationName: patch.organizationName } : {}),
        ...(patch.organizationCode ? { organizationCode: patch.organizationCode } : {}),
        ...(patch.logoUrl !== undefined ? { logoUrl: patch.logoUrl } : {}),
        ...(patch.bannerUrl !== undefined ? { bannerUrl: patch.bannerUrl } : {}),
      };
      this._userInfo.set(updatedUser);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
      }
    }
  }

  // ── Private helpers ────────────────────────────────────────────
  applyAuthSession(data: LoginResponse): void {
    if (!data?.accessToken) return;
    this.setSession(data);
    this.loadEffectivePermissions().subscribe({ error: () => {} });
    this.getMyOrganizations().subscribe({ error: () => {} });
  }

  private setSession(data: LoginResponse, triggerThemeLoad: boolean = true): void {
    if (!data.accessToken) return;
    const token = data.accessToken;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TOKEN_KEY, token);
    }
    this._token.set(token);

    let info: UserInfo;
    const tokenPayload = this.parseToken(token);
    if (data.user) {
      info = {
        userId:         data.user.id,
        username:       data.user.username,
        roles:          data.user.roles ?? [],
        fullName:       data.user.fullName,
        email:          data.user.email,
        organizationId: tokenPayload?.organizationId ?? data.user.organizationId,
        organizationCode: data.user.organizationCode,
        organizationName: data.user.organizationName,
        logoUrl:        data.user.logoUrl,
        bannerUrl:      data.user.bannerUrl,
        avatarUrl:      data.user.avatarUrl,
        phone:          data.user.phone,
        address:        data.user.address,
        city:           data.user.city,
        documentId:     data.user.documentId,
      };
      if (data.user.organizationId) {
        const storeObj: StoreMembershipItemDTO = {
          organizationId: data.user.organizationId,
          organizationCode: data.user.organizationCode || '',
          organizationName: data.user.organizationName || '',
          logoUrl: data.user.logoUrl,
          bannerUrl: data.user.bannerUrl,
          isCurrent: true
        };
        this._currentStore.set(storeObj);
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(STORE_KEY, JSON.stringify(storeObj));
        }
      }
    } else {
      info = tokenPayload ?? { userId: 0, username: '', roles: [] };
    }

    const targetOrgId = tokenPayload?.organizationId ?? data.user?.organizationId;
    if (data.availableStores && data.availableStores.length > 0) {
      this._availableStores.set(data.availableStores);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORES_KEY, JSON.stringify(data.availableStores));
      }
      if (targetOrgId) {
        const found = data.availableStores.find(s => s.organizationId === targetOrgId);
        if (found) {
          this._currentStore.set(found);
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(STORE_KEY, JSON.stringify(found));
          }
        }
      }
    } else if (targetOrgId && this._availableStores().length > 0) {
      const updatedStores = this._availableStores().map(s => ({
        ...s,
        isCurrent: s.organizationId === targetOrgId
      }));
      this._availableStores.set(updatedStores);
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORES_KEY, JSON.stringify(updatedStores));
      }
      const found = updatedStores.find(s => s.organizationId === targetOrgId);
      if (found) {
        this._currentStore.set(found);
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(STORE_KEY, JSON.stringify(found));
        }
      }
    }

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(USER_KEY, JSON.stringify(info));
    }
    this._userInfo.set(info);
    if (triggerThemeLoad) {
      this.themeService.loadPreferences(info?.userId, targetOrgId, info?.organizationCode).subscribe({ error: () => {} });
    }
  }

  private loadToken(): string | null {
    if (typeof localStorage === 'undefined') return null;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        return null;
      }
      return token;
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      return null;
    }
  }

  private loadUserInfo(): UserInfo | null {
    const token = this.loadToken();
    if (!token) return null;

    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(USER_KEY);
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // ignore parsing error
        }
      }
    }
    return this.parseToken(token);
  }

  private loadCurrentStore(): StoreMembershipItemDTO | null {
    if (typeof localStorage === 'undefined') return null;
    const saved = localStorage.getItem(STORE_KEY);
    if (!saved) return null;
    try {
      return JSON.parse(saved);
    } catch {
      return null;
    }
  }

  private loadAvailableStores(): StoreMembershipItemDTO[] {
    if (typeof localStorage === 'undefined') return [];
    const saved = localStorage.getItem(STORES_KEY);
    if (!saved) return [];
    try {
      return JSON.parse(saved);
    } catch {
      return [];
    }
  }

  private loadStoredPermissions(): Record<string, AccessLevel> {
    if (typeof localStorage === 'undefined') return {};
    const saved = localStorage.getItem(PERMISSIONS_KEY);
    if (!saved) return {};
    try {
      return JSON.parse(saved);
    } catch {
      return {};
    }
  }

  private loadStoredActions(): Record<string, string[]> {
    if (typeof localStorage === 'undefined') return {};
    const saved = localStorage.getItem(ACTIONS_KEY);
    if (!saved) return {};
    try {
      return JSON.parse(saved);
    } catch {
      return {};
    }
  }

  private parseToken(token: string | null): UserInfo | null {
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return {
        userId:         payload['userId'],
        username:       payload['sub'],
        roles:          payload['roles'] ?? [],
        organizationId: payload['orgId'],
      };
    } catch {
      return null;
    }
  }
}
