import { Component, inject, signal, computed, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { BranchService } from '../../../core/services/branch.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { OrganizationService } from '../../../core/services/organization.service';
import { BranchRequest, BranchResponse, ResourceUsage } from '../../../models/organization.models';
import { Warehouse, WarehouseRequest } from '../../../models/inventory.models';

import { RouterLink } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';

type Tab = 'branches' | 'warehouses';

/**
 * Gestión de sucursales y sus almacenes (ROLE_ADMIN).
 *
 * - No envía organizationId: el tenant lo resuelve el backend desde el JWT.
 * - Los límites del plan los aplica el backend (PlanLimitService); aquí solo se
 *   muestran como referencia y se refleja el error de negocio si se excede.
 * - No existe borrado destructivo: solo activar / desactivar.
 */
@Component({
  selector: 'app-branches-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './branches-list.component.html',
})
export class BranchesListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly branchSvc = inject(BranchService);
  private readonly invSvc = inject(InventoryService);
  private readonly orgSvc = inject(OrganizationService);
  protected readonly auth = inject(AuthService);

  protected readonly activeTab = signal<Tab>('branches');

  // Data
  protected readonly branches = signal<BranchResponse[]>([]);
  protected readonly warehouses = signal<Warehouse[]>([]);
  protected readonly branchUsage = signal<ResourceUsage | null>(null);
  protected readonly warehouseUsage = signal<ResourceUsage | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly actionMessage = signal<string | null>(null);

  protected readonly activeBranches = computed(() => this.branches().filter(b => b.isActive));

  protected readonly warehouseCountByBranch = computed(() => {
    const counts = new Map<number, { total: number; active: number }>();
    for (const w of this.warehouses()) {
      const id = w.branch?.id;
      if (id == null) continue;
      const c = counts.get(id) ?? { total: 0, active: 0 };
      c.total++;
      if (w.isActive) c.active++;
      counts.set(id, c);
    }
    return counts;
  });

  // Branch modal
  protected readonly isBranchModalOpen = signal(false);
  protected readonly editingBranchId = signal<number | null>(null);
  protected readonly submittingBranch = signal(false);
  protected readonly branchFormError = signal<string | null>(null);

  protected branchForm: FormGroup = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(50)]],
    name: ['', [Validators.required, Validators.maxLength(150)]],
    address: ['', [Validators.maxLength(250)]],
  });

  // Warehouse modal
  protected readonly isWarehouseModalOpen = signal(false);
  protected readonly editingWarehouse = signal<Warehouse | null>(null);
  protected readonly submittingWarehouse = signal(false);
  protected readonly warehouseFormError = signal<string | null>(null);

  protected warehouseForm: FormGroup = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(50)]],
    name: ['', [Validators.required, Validators.maxLength(150)]],
    address: ['', [Validators.required]],
    branchId: [null as number | null, [Validators.required]],
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isBranchModalOpen()) this.closeBranchModal();
    if (this.isWarehouseModalOpen()) this.closeWarehouseModal();
  }

  ngOnInit(): void {
    this.loadAll();
  }

  protected loadAll(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      branches: this.branchSvc.getAll(true),
      warehouses: this.invSvc.getWarehouses(true),
    }).subscribe({
      next: ({ branches, warehouses }) => {
        this.branches.set(branches);
        this.warehouses.set(warehouses);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(this.extractErrorMessage(e, 'Error al cargar sucursales y almacenes'));
        this.loading.set(false);
      },
    });
    this.loadUsage();
  }

  private loadUsage(): void {
    this.orgSvc.getCurrent().subscribe({
      next: (d) => {
        this.branchUsage.set(d.usage.branches);
        this.warehouseUsage.set(d.usage.warehouses);
      },
      error: () => {
        this.branchUsage.set(null);
        this.warehouseUsage.set(null);
      },
    });
  }

  protected isAtLimit(u: ResourceUsage | null): boolean {
    return !!u && !u.unlimited && u.limit != null && u.used >= u.limit;
  }

  protected usageLabel(u: ResourceUsage | null): string {
    if (!u) return '';
    return u.unlimited ? `${u.used} · Ilimitado` : `${u.used} de ${u.limit}`;
  }

  protected switchTab(tab: Tab): void {
    this.activeTab.set(tab);
  }

  private flash(msg: string): void {
    this.actionMessage.set(msg);
    setTimeout(() => this.actionMessage.set(null), 4000);
  }

  // ── Branch modal ────────────────────────────────────────────────
  protected openCreateBranch(): void {
    this.editingBranchId.set(null);
    this.branchFormError.set(null);
    this.branchForm.reset({ code: '', name: '', address: '' });
    this.isBranchModalOpen.set(true);
  }

  protected openEditBranch(b: BranchResponse): void {
    this.editingBranchId.set(b.id);
    this.branchFormError.set(null);
    this.branchForm.reset({ code: b.code, name: b.name, address: b.address ?? '' });
    this.isBranchModalOpen.set(true);
  }

  protected closeBranchModal(): void {
    this.isBranchModalOpen.set(false);
    this.editingBranchId.set(null);
    this.branchFormError.set(null);
    this.submittingBranch.set(false);
  }

  protected onSaveBranch(): void {
    if (this.branchForm.invalid) {
      this.branchForm.markAllAsTouched();
      return;
    }
    const v = this.branchForm.getRawValue();
    const req: BranchRequest = {
      code: (v.code || '').trim().toUpperCase(),
      name: (v.name || '').trim(),
      address: (v.address || '').trim() || undefined,
    };
    const id = this.editingBranchId();
    this.submittingBranch.set(true);
    this.branchFormError.set(null);

    const obs = id ? this.branchSvc.update(id, req) : this.branchSvc.create(req);
    obs.subscribe({
      next: (saved) => {
        this.closeBranchModal();
        this.flash(id ? `Sucursal "${saved.name}" actualizada.` : `Sucursal "${saved.name}" creada.`);
        this.loadAll();
      },
      error: (err) => {
        this.submittingBranch.set(false);
        this.branchFormError.set(this.extractErrorMessage(err, 'Error al guardar la sucursal'));
      },
    });
  }

  protected onToggleBranch(b: BranchResponse): void {
    const action = b.isActive ? 'desactivar' : 'activar';
    if (!confirm(`¿Desea ${action} la sucursal "${b.name}"?`)) return;
    this.branchSvc.toggleStatus(b.id).subscribe({
      next: (u) => {
        this.flash(`Sucursal "${u.name}" ${u.isActive ? 'activada' : 'desactivada'}.`);
        this.loadAll();
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo cambiar el estado de la sucursal'));
        setTimeout(() => this.error.set(null), 6000);
      },
    });
  }

  // ── Warehouse modal ─────────────────────────────────────────────
  protected openCreateWarehouse(): void {
    this.editingWarehouse.set(null);
    this.warehouseFormError.set(null);
    const defaultBranch = this.activeBranches()[0]?.id ?? null;
    this.warehouseForm.reset({ code: '', name: '', address: '', branchId: defaultBranch });
    this.isWarehouseModalOpen.set(true);
  }

  protected openEditWarehouse(w: Warehouse): void {
    this.editingWarehouse.set(w);
    this.warehouseFormError.set(null);
    this.warehouseForm.reset({
      code: w.code,
      name: w.name,
      address: w.address ?? '',
      branchId: w.branch?.id ?? null,
    });
    this.isWarehouseModalOpen.set(true);
  }

  protected closeWarehouseModal(): void {
    this.isWarehouseModalOpen.set(false);
    this.editingWarehouse.set(null);
    this.warehouseFormError.set(null);
    this.submittingWarehouse.set(false);
  }

  /** Sucursales seleccionables: activas + la actual del almacén en edición (aunque esté inactiva). */
  protected selectableBranches(): BranchResponse[] {
    const currentId = this.editingWarehouse()?.branch?.id;
    return this.branches().filter(b => b.isActive || b.id === currentId);
  }

  protected onSaveWarehouse(): void {
    if (this.warehouseForm.invalid) {
      this.warehouseForm.markAllAsTouched();
      return;
    }
    const v = this.warehouseForm.getRawValue();
    const req: WarehouseRequest = {
      code: (v.code || '').trim().toUpperCase(),
      name: (v.name || '').trim(),
      address: (v.address || '').trim(),
      branchId: Number(v.branchId),
    };
    const editing = this.editingWarehouse();
    this.submittingWarehouse.set(true);
    this.warehouseFormError.set(null);

    const obs = editing ? this.invSvc.updateWarehouse(editing.id, req) : this.invSvc.createWarehouse(req);
    obs.subscribe({
      next: (saved) => {
        this.closeWarehouseModal();
        this.flash(editing ? `Almacén "${saved.name}" actualizado.` : `Almacén "${saved.name}" creado.`);
        this.loadAll();
      },
      error: (err) => {
        this.submittingWarehouse.set(false);
        this.warehouseFormError.set(this.extractErrorMessage(err, 'Error al guardar el almacén'));
      },
    });
  }

  protected onToggleWarehouse(w: Warehouse): void {
    const action = w.isActive ? 'desactivar' : 'activar';
    if (!confirm(`¿Desea ${action} el almacén "${w.name}"?`)) return;
    this.invSvc.toggleWarehouseStatus(w.id).subscribe({
      next: (u) => {
        this.flash(`Almacén "${u.name}" ${u.isActive ? 'activado' : 'desactivado'}.`);
        this.loadAll();
      },
      error: (err) => {
        this.error.set(this.extractErrorMessage(err, 'No se pudo cambiar el estado del almacén'));
        setTimeout(() => this.error.set(null), 6000);
      },
    });
  }

  protected isInvalid(form: FormGroup, field: string): boolean {
    const c = form.get(field);
    return !!(c && c.invalid && (c.dirty || c.touched));
  }

  private extractErrorMessage(err: any, fallback: string): string {
    if (!err) return fallback;
    const apiError = err.error?.error;
    if (apiError) {
      if (Array.isArray(apiError.details) && apiError.details.length > 0) {
        return apiError.details.join('. ');
      }
      if (apiError.message) return apiError.message;
    }
    if (err.error?.message) return err.error.message;
    if (typeof err.error === 'string') return err.error;
    return err.message || fallback;
  }
}
