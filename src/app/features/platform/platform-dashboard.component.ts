import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PlatformService } from '../../core/services/platform.service';
import { resolveMediaUrl } from '../../core/utils/media.utils';
import { PublicPlanService } from '../../core/services/public-plan.service';
import { AuthService } from '../../auth/auth.service';
import { ToastService } from '../../shared/toast/toast.service';
import { PlatformOrganizationSummary } from '../../models/platform.models';

@Component({
  selector: 'app-platform-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './platform-dashboard.component.html',
})
export class PlatformDashboardComponent implements OnInit {
  readonly resolveMediaUrl = resolveMediaUrl;
  protected readonly platformSvc = inject(PlatformService);
  protected readonly publicPlanSvc = inject(PublicPlanService);
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  // Data signals
  organizations = signal<PlatformOrganizationSummary[]>([]);
  totalElements = signal(0);
  totalPages = signal(0);
  page = signal(0);
  size = signal(15);
  loading = signal(false);
  error = signal<string | null>(null);

  // Dynamic Plans from Backend
  availablePlans = signal<Array<{ code: string; name: string }>>([]);

  // Metrics summary
  activeCount = signal(0);
  suspendedCount = signal(0);

  // Filters
  search = signal('');
  selectedStatus = signal<string>('ALL');
  selectedPlan = signal<string>('ALL');
  selectedCategory = signal<string>('ALL');

  // Suspension modal
  suspendingOrg = signal<PlatformOrganizationSummary | null>(null);
  suspensionReason = signal('');
  isSuspending = signal(false);

  ngOnInit(): void {
    this.loadPlans();
    this.loadOrganizations();
  }

  loadPlans(): void {
    this.publicPlanSvc.getPlans().subscribe({
      next: (plans) => {
        if (plans && plans.length > 0) {
          this.availablePlans.set(plans.map(p => ({ code: p.code, name: p.name })));
        } else {
          this.setFallbackPlans();
        }
      },
      error: () => this.setFallbackPlans()
    });
  }

  private setFallbackPlans(): void {
    this.availablePlans.set([
      { code: 'BASIC', name: 'Plan Básico' },
      { code: 'PROFESSIONAL', name: 'Plan Profesional' },
      { code: 'MAX', name: 'Plan Empresarial (Max)' }
    ]);
  }

  planCommercialName(code?: string): string {
    if (!code) return 'Básico';
    switch (code.toUpperCase()) {
      case 'BASIC': return 'Básico';
      case 'PROFESSIONAL': return 'Profesional';
      case 'MAX': return 'Empresarial (Max)';
      case 'ENTERPRISE': return 'Empresarial';
      default: return code;
    }
  }

  loadOrganizations(pageNumber = 0): void {
    this.loading.set(true);
    this.error.set(null);
    this.page.set(pageNumber);

    let isActiveParam: boolean | undefined = undefined;
    if (this.selectedStatus() === 'ACTIVE') isActiveParam = true;
    if (this.selectedStatus() === 'SUSPENDED') isActiveParam = false;

    const planParam = this.selectedPlan() !== 'ALL' ? this.selectedPlan() : undefined;
    const catParam = this.selectedCategory() !== 'ALL' ? this.selectedCategory() : undefined;

    this.platformSvc.getOrganizations({
      search: this.search().trim() || undefined,
      isActive: isActiveParam,
      plan: planParam,
      category: catParam,
      page: pageNumber,
      size: this.size(),
    }).subscribe({
      next: (resp) => {
        this.organizations.set(resp.content || []);
        this.totalElements.set(resp.totalElements || 0);
        this.totalPages.set(resp.totalPages || 0);
        this.loading.set(false);

        // Calculate counts
        const orgs = resp.content || [];
        this.activeCount.set(orgs.filter(o => o.isActive).length);
        this.suspendedCount.set(orgs.filter(o => !o.isActive).length);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error?.message || 'Error al consultar las empresas de la plataforma.');
      }
    });
  }

  onFilterChange(): void {
    this.loadOrganizations(0);
  }

  openSuspendModal(org: PlatformOrganizationSummary, event: Event): void {
    event.stopPropagation();
    this.suspendingOrg.set(org);
    this.suspensionReason.set('');
  }

  closeSuspendModal(): void {
    this.suspendingOrg.set(null);
    this.suspensionReason.set('');
    this.isSuspending.set(false);
  }

  confirmSuspend(): void {
    const org = this.suspendingOrg();
    if (!org) return;

    const reason = this.suspensionReason().trim();
    if (!reason) {
      this.toast.show('warning', 'Debe especificar el motivo de la suspensión.');
      return;
    }

    this.isSuspending.set(true);
    this.platformSvc.suspendOrganization(org.id, reason).subscribe({
      next: (updated) => {
        this.isSuspending.set(false);
        this.closeSuspendModal();
        this.toast.show('success', `La empresa "${updated.name}" ha sido suspendida.`);
        this.loadOrganizations(this.page());
      },
      error: (err) => {
        this.isSuspending.set(false);
        this.toast.show('error', err?.error?.error?.message || 'Error al suspender la empresa.');
      }
    });
  }

  reactivateOrg(org: PlatformOrganizationSummary, event: Event): void {
    event.stopPropagation();
    if (!confirm(`¿Desea reactivar el acceso operativo y suscripción para la empresa "${org.name}"?`)) {
      return;
    }

    this.platformSvc.reactivateOrganization(org.id).subscribe({
      next: (updated) => {
        this.toast.show('success', `La empresa "${updated.name}" ha sido reactivada.`);
        this.loadOrganizations(this.page());
      },
      error: (err) => {
        this.toast.show('error', err?.error?.error?.message || 'Error al reactivar la empresa.');
      }
    });
  }

  toggleCatalog(org: PlatformOrganizationSummary, event: Event): void {
    event.stopPropagation();
    this.platformSvc.togglePublicCatalog(org.id).subscribe({
      next: (updated) => {
        const state = updated.publicCatalogEnabled ? 'habilitado' : 'deshabilitado';
        this.toast.show('info', `Catálogo público ${state} para "${updated.name}".`);
        this.loadOrganizations(this.page());
      },
      error: (err) => {
        this.toast.show('error', err?.error?.error?.message || 'Error al actualizar catálogo público.');
      }
    });
  }
}
