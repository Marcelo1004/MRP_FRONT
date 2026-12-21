import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RoleService } from '../../core/services/role.service';
import { AuthService } from '../../auth/auth.service';
import { ToastService } from '../../shared/toast/toast.service';
import {
  RoleResponse,
  ModulePermission,
  AccessLevel,
  PermissionPreset,
  APP_MODULES,
  MODULE_AVAILABLE_ACTIONS,
  ModuleActionDef,
  derivePermissionPreset,
  getActionsForPreset,
  togglePermissionAction,
} from '../../models/permission.models';

import { Router } from '@angular/router';
import { PlanEntitlementService } from '../../core/services/plan-entitlement.service';

@Component({
  selector: 'app-roles-matrix',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './roles-matrix.component.html',
  styleUrl: './roles-matrix.component.css',
})
export class RolesMatrixComponent implements OnInit {
  private readonly roleService = inject(RoleService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly entitlements = inject(PlanEntitlementService);

  readonly modules = APP_MODULES;
  readonly availableActions = MODULE_AVAILABLE_ACTIONS;

  // Feature entitlement
  readonly hasCustomRoles = () => this.entitlements.hasFeature('CUSTOM_ROLES');

  readonly savedCustomRolesCount = () => {
    const fromEntitlements = this.entitlements.customRolesCount();
    if (fromEntitlements > 0) return fromEntitlements;
    return this.roles().filter(r => !r.isSystem).length;
  };

  readonly usersWithCustomRolesCount = () => this.entitlements.usersWithCustomRolesCount();

  goToUpgrade(): void {
    this.router.navigate(['/organization']);
  }

  goToUsers(): void {
    this.router.navigate(['/users']);
  }

  // State signals
  roles = signal<RoleResponse[]>([]);
  selectedRole = signal<RoleResponse | null>(null);
  presetsMap = signal<Record<string, PermissionPreset>>({});
  actionsMap = signal<Record<string, string[]>>({});
  customExpandedMap = signal<Record<string, boolean>>({});
  isLoadingRoles = signal(false);
  isLoadingPermissions = signal(false);
  isSaving = signal(false);

  // New role modal state
  showCreateModal = signal(false);
  newRoleName = signal('');
  newRoleDescription = signal('');
  isCreatingRole = signal(false);

  ngOnInit(): void {
    this.loadRoles();
  }

  loadRoles(): void {
    this.isLoadingRoles.set(true);
    this.roleService.getRoles().subscribe({
      next: (list) => {
        // Exclude platform roles from tenant management view
        const tenantList = (list || []).filter(
          (r) => r.name !== 'ROLE_SUPERADMIN' && r.name !== 'ROLE_MODERATOR'
        );
        this.roles.set(tenantList);
        this.isLoadingRoles.set(false);
        if (tenantList.length > 0 && !this.selectedRole()) {
          this.selectRole(tenantList[0]);
        }
      },
      error: (err) => {
        this.isLoadingRoles.set(false);
        this.toast.show('error', err?.error?.error?.message || 'Error al cargar roles');
      },
    });
  }

  selectRole(role: RoleResponse): void {
    this.selectedRole.set(role);
    this.isLoadingPermissions.set(true);
    this.roleService.getRolePermissions(role.id).subscribe({
      next: (resp) => {
        const presets: Record<string, PermissionPreset> = {};
        const actions: Record<string, string[]> = {};
        const expanded: Record<string, boolean> = {};

        for (const m of this.modules) {
          const perm = resp.permissions.find((p) => p.module === m.code);
          let acts = perm?.actions && perm.actions.length > 0 ? [...perm.actions] : [];

          // Backward compatibility fallback from access level
          if (acts.length === 0 && perm) {
            if (perm.access === 'WRITE') {
              acts = (this.availableActions[m.code] || []).map((a) => a.code);
            } else if (perm.access === 'READ') {
              acts = ['VIEW'];
            }
          }

          actions[m.code] = acts;
          const preset = this.derivePreset(m.code, acts);
          presets[m.code] = preset;
          expanded[m.code] = preset === 'CUSTOM';
        }

        this.actionsMap.set(actions);
        this.presetsMap.set(presets);
        this.customExpandedMap.set(expanded);
        this.isLoadingPermissions.set(false);
      },
      error: (err) => {
        this.isLoadingPermissions.set(false);
        this.toast.show('error', err?.error?.error?.message || 'Error al cargar permisos del rol');
      },
    });
  }

  derivePreset(moduleCode: string, acts: string[]): PermissionPreset {
    return derivePermissionPreset(moduleCode, acts);
  }

  setPreset(moduleCode: string, preset: PermissionPreset): void {
    const role = this.selectedRole();
    if (!role) return;

    if (this.isProtectedAdminModule(moduleCode) && preset !== 'WRITE') {
      this.toast.show('warning', 'Los permisos de Administración no pueden reducirse para el rol de Administrador.');
      return;
    }

    const currentActions = { ...this.actionsMap() };
    const currentPresets = { ...this.presetsMap() };
    const currentExpanded = { ...this.customExpandedMap() };

    const acts = getActionsForPreset(moduleCode, preset, currentActions[moduleCode]);
    currentActions[moduleCode] = acts;
    currentPresets[moduleCode] = preset;
    if (preset === 'CUSTOM') {
      currentExpanded[moduleCode] = true;
    } else {
      currentExpanded[moduleCode] = false;
    }

    this.actionsMap.set(currentActions);
    this.presetsMap.set(currentPresets);
    this.customExpandedMap.set(currentExpanded);
  }

  toggleAction(moduleCode: string, actionCode: string): void {
    const role = this.selectedRole();
    if (!role) return;

    if (this.isProtectedAdminModule(moduleCode)) {
      this.toast.show('warning', 'Los permisos de Administración no pueden reducirse para el rol de Administrador.');
      return;
    }

    const currentActions = { ...this.actionsMap() };
    const updated = togglePermissionAction(moduleCode, actionCode, currentActions[moduleCode] || []);
    currentActions[moduleCode] = updated;

    const currentPresets = { ...this.presetsMap() };
    currentPresets[moduleCode] = this.derivePreset(moduleCode, updated);

    const currentExpanded = { ...this.customExpandedMap() };
    currentExpanded[moduleCode] = true;

    this.actionsMap.set(currentActions);
    this.presetsMap.set(currentPresets);
    this.customExpandedMap.set(currentExpanded);
  }

  isCustomOpen(moduleCode: string): boolean {
    return this.customExpandedMap()[moduleCode] || this.presetsMap()[moduleCode] === 'CUSTOM';
  }

  isActionChecked(moduleCode: string, actionCode: string): boolean {
    return this.actionsMap()[moduleCode]?.includes(actionCode) ?? false;
  }

  isProtectedAdminModule(moduleCode: string): boolean {
    const role = this.selectedRole();
    return role?.name === 'ROLE_ADMIN' && (moduleCode === 'USERS' || moduleCode === 'ORGANIZATION');
  }

  savePermissions(): void {
    const role = this.selectedRole();
    if (!role) return;

    this.isSaving.set(true);
    const actionsState = this.actionsMap();

    const list: ModulePermission[] = this.modules.map((m) => {
      const acts = actionsState[m.code] || [];
      let level: AccessLevel = 'HIDDEN';
      if (acts.includes('VIEW')) {
        level = acts.length === 1 && acts[0] === 'VIEW' ? 'READ' : 'WRITE';
      }
      return {
        module: m.code,
        access: level,
        actions: acts,
      };
    });

    this.roleService.updateRolePermissions(role.id, { permissions: list }).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.toast.show('success', `Permisos y acciones actualizados correctamente para ${role.name}`);
        this.auth.loadEffectivePermissions().subscribe({ error: () => {} });
      },
      error: (err) => {
        this.isSaving.set(false);
        this.toast.show('error', err?.error?.error?.message || 'Error al guardar permisos');
      },
    });
  }

  openCreateModal(): void {
    this.newRoleName.set('');
    this.newRoleDescription.set('');
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  submitCreateRole(): void {
    const name = this.newRoleName().trim();
    if (!name) {
      this.toast.show('warning', 'El código del rol es obligatorio.');
      return;
    }

    const normalized = name.toUpperCase().startsWith('ROLE_') ? name.toUpperCase() : `ROLE_${name.toUpperCase()}`;
    if (normalized === 'ROLE_SUPERADMIN' || normalized === 'ROLE_MODERATOR') {
      this.toast.show('error', 'No se puede crear ni asignar roles de plataforma (ROLE_SUPERADMIN, ROLE_MODERATOR).');
      return;
    }

    this.isCreatingRole.set(true);
    this.roleService.createRole({
      name,
      description: this.newRoleDescription().trim(),
    }).subscribe({
      next: (created) => {
        this.isCreatingRole.set(false);
        this.closeCreateModal();
        this.toast.show('success', `Rol ${created.name} creado exitosamente.`);
        this.loadRoles();
        this.selectRole(created);
      },
      error: (err) => {
        this.isCreatingRole.set(false);
        this.toast.show('error', err?.error?.error?.message || 'Error al crear rol');
      },
    });
  }

  deleteCustomRole(role: RoleResponse, event: Event): void {
    event.stopPropagation();
    if (role.isSystem) return;
    if (!confirm(`¿Está seguro de eliminar el rol personalizado "${role.name}"? Los usuarios asignados perderán este rol.`)) {
      return;
    }

    this.roleService.deleteRole(role.id).subscribe({
      next: () => {
        this.toast.show('success', `Rol ${role.name} eliminado.`);
        if (this.selectedRole()?.id === role.id) {
          this.selectedRole.set(null);
        }
        this.loadRoles();
      },
      error: (err) => {
        this.toast.show('error', err?.error?.error?.message || 'Error al eliminar el rol');
      }
    });
  }
}
