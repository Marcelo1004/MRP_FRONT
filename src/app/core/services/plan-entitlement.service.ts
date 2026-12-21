import { inject, Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiResponse } from '../../models/api.models';
import { OrganizationUsageResponse } from '../../models/organization.models';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../auth/auth.service';

@Injectable({ providedIn: 'root' })
export class PlanEntitlementService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private readonly _enabledFeatures = signal<string[]>([]);
  private readonly _planCode = signal<string>('FREE');
  private readonly _complianceStatus = signal<string>('COMPLIANT');
  private readonly _complianceViolations = signal<string[]>([]);
  private readonly _customRolesCount = signal<number>(0);
  private readonly _usersWithCustomRolesCount = signal<number>(0);
  private readonly _loaded = signal<boolean>(false);

  readonly enabledFeatures = this._enabledFeatures.asReadonly();
  readonly planCode = this._planCode.asReadonly();
  readonly complianceStatus = this._complianceStatus.asReadonly();
  readonly complianceViolations = this._complianceViolations.asReadonly();
  readonly customRolesCount = this._customRolesCount.asReadonly();
  readonly usersWithCustomRolesCount = this._usersWithCustomRolesCount.asReadonly();
  readonly loaded = this._loaded.asReadonly();

  constructor() {
    if (this.auth.isLoggedIn() && !this.auth.isPlatformUser()) {
      this.refreshEntitlements();
    }
  }

  refreshEntitlements(): void {
    if (!this.auth.isLoggedIn() || this.auth.isPlatformUser()) {
      return;
    }
    this.http.get<ApiResponse<OrganizationUsageResponse>>(`${environment.apiUrl}/organizations/current`)
      .subscribe({
        next: (resp) => {
          if (resp.data) {
            this._enabledFeatures.set(resp.data.enabledFeatures || []);
            this._planCode.set(resp.data.plan?.code || 'FREE');
            this._complianceStatus.set(resp.data.complianceStatus || 'COMPLIANT');
            this._complianceViolations.set(resp.data.complianceViolations || []);
            this._customRolesCount.set(resp.data.customRolesCount ?? 0);
            this._usersWithCustomRolesCount.set(resp.data.usersWithCustomRolesCount ?? 0);
            this._loaded.set(true);
          }
        },
        error: () => {
          // Fallback if unable to fetch
          this._loaded.set(true);
        }
      });
  }

  hasFeature(featureCode: string): boolean {
    if (this.auth.isPlatformUser()) {
      return true;
    }
    // If not loaded yet, fallback to checking plan name if available or allow default features
    const feats = this._enabledFeatures();
    if (feats.length > 0) {
      return feats.includes(featureCode);
    }
    // Fallback based on known defaults if features list is empty
    if (featureCode === 'CUSTOM_ROLES' || featureCode === 'REPORTS' || featureCode === 'TENANT_BACKUP_RESTORE') {
      const plan = this._planCode().toUpperCase();
      return plan === 'PROFESSIONAL' || plan === 'MAX' || plan === 'ENTERPRISE';
    }
    return true;
  }
}
