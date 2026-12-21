import { Component, inject, signal, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../auth/auth.service';
import { UserResponseDTO, UserRole, UserCreateRequest, UserUpdateRequest, PasswordResetRequest } from '../../../models/user.models';
import { PageResponse } from '../../../models/api.models';

import { RoleService } from '../../../core/services/role.service';
import { PlanEntitlementService } from '../../../core/services/plan-entitlement.service';

export interface RoleOption {
  value: string;
  label: string;
  badgeClass: string;
}

export const ROLE_OPTIONS: RoleOption[] = [
  {
    value: 'ROLE_ADMIN',
    label: 'Administrador del Sistema',
    badgeClass: 'bg-purple-50 text-purple-700 border border-purple-200',
  },
  {
    value: 'ROLE_PLANNER',
    label: 'Planificador de Producción',
    badgeClass: 'bg-sky-50 text-sky-800 border border-sky-200',
  },
  {
    value: 'ROLE_PURCHASER',
    label: 'Encargado de Compras',
    badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  },
  {
    value: 'ROLE_WAREHOUSE',
    label: 'Operador de Almacén',
    badgeClass: 'bg-amber-50 text-amber-700 border border-amber-200',
  },
];

export const PASSWORD_COMPLEXITY_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{8,}$/;

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './users-list.component.html',
})
export class UsersListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userSvc = inject(UserService);
  private readonly roleSvc = inject(RoleService);
  protected readonly entitlements = inject(PlanEntitlementService);
  protected readonly authSvc = inject(AuthService);

  protected readonly roleOptions = ROLE_OPTIONS;
  protected readonly availableRoles = signal<{ value: string; label: string; badgeClass: string }[]>(
    ROLE_OPTIONS.map(r => ({ value: r.value, label: `${r.label} (${r.value})`, badgeClass: r.badgeClass }))
  );

  // Table State
  protected readonly page = signal<PageResponse<UserResponseDTO> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  // User Modal State (Create / Edit)
  protected readonly isUserModalOpen = signal(false);
  protected readonly isEditing = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly submittingUser = signal(false);
  protected readonly userFormError = signal<string | null>(null);

  // Password Reset Modal State
  protected readonly isPasswordModalOpen = signal(false);
  protected readonly passwordTargetUser = signal<UserResponseDTO | null>(null);
  protected readonly submittingPassword = signal(false);
  protected readonly passwordFormError = signal<string | null>(null);
  protected readonly passwordSuccessMsg = signal<string | null>(null);

  // Action status message
  protected readonly actionMessage = signal<string | null>(null);

  protected userForm: FormGroup = this.fb.group({
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    fullName: ['', [Validators.required]],
    password: ['', [Validators.minLength(8)]],
    role: ['ROLE_PLANNER', [Validators.required]],
  });

  protected passwordForm: FormGroup = this.fb.group({
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.pattern(PASSWORD_COMPLEXITY_PATTERN)]],
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isUserModalOpen()) {
      this.closeUserModal();
    }
    if (this.isPasswordModalOpen()) {
      this.closePasswordModal();
    }
  }

  ngOnInit(): void {
    this.loadUsers();
    this.loadRoles();
  }

  protected loadRoles(): void {
    this.roleSvc.getRoles().subscribe({
      next: (rolesList) => {
        if (rolesList && rolesList.length > 0) {
          const hasCustom = this.entitlements.hasFeature('CUSTOM_ROLES');
          this.availableRoles.set(
            rolesList.map(r => {
              const baseOpt = ROLE_OPTIONS.find(o => o.value === r.name);
              const isCustom = !r.isSystem;
              let label = baseOpt ? `${baseOpt.label} (${r.name})` : `${r.name}${r.description ? ' — ' + r.description : ''}`;
              if (isCustom && !hasCustom) {
                label += ' 🔒 (Plan sin CUSTOM_ROLES)';
              }
              return {
                value: r.name,
                label,
                badgeClass: baseOpt ? baseOpt.badgeClass : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              };
            })
          );
        }
      },
      error: () => {}
    });
  }

  protected hasCustomRoles(): boolean {
    return this.entitlements.hasFeature('CUSTOM_ROLES');
  }

  protected isCustomRole(roleName: string): boolean {
    if (!roleName) return false;
    const r = roleName.toUpperCase();
    return !['ROLE_ADMIN', 'ROLE_PLANNER', 'ROLE_PURCHASER', 'ROLE_WAREHOUSE', 'ROLE_CLIENT', 'ROLE_SUPERADMIN', 'ROLE_MODERATOR'].includes(r);
  }

  protected loadUsers(page = 0): void {
    this.loading.set(true);
    this.error.set(null);
    this.userSvc.getAll(page, 20).subscribe({
      next: (p) => {
        this.page.set(p);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(this.extractErrorMessage(e, 'Error al cargar los usuarios'));
        this.loading.set(false);
      },
    });
  }

  protected currentPageNumber(): number {
    return this.page()?.pageNumber ?? this.page()?.number ?? 0;
  }

  // ── Role & Badge Helpers ──────────────────────────────────────────
  protected getRoleLabel(role: string): string {
    return this.availableRoles().find(r => r.value === role)?.label ?? role;
  }

  protected getRoleBadgeClass(role: string): string {
    return this.availableRoles().find(r => r.value === role)?.badgeClass ?? 'bg-slate-100 text-slate-700 border border-slate-200';
  }

  protected isSelf(user: UserResponseDTO): boolean {
    const currentId = this.authSvc.currentUser()?.userId;
    const currentUsername = this.authSvc.currentUser()?.username;
    return (currentId !== undefined && currentId === user.id) || currentUsername === user.username;
  }

  // ── User Modal (Create / Edit) ────────────────────────────────────
  protected openCreateModal(): void {
    this.isEditing.set(false);
    this.editingId.set(null);
    this.userFormError.set(null);
    this.userForm.reset({
      username: '',
      email: '',
      fullName: '',
      password: '',
      role: 'ROLE_PLANNER',
    });
    this.userForm.get('username')?.enable();
    this.userForm.get('password')?.setValidators([
      Validators.required,
      Validators.minLength(8),
      Validators.pattern(PASSWORD_COMPLEXITY_PATTERN)
    ]);
    this.userForm.get('password')?.updateValueAndValidity();
    this.isUserModalOpen.set(true);
  }

  protected openEditModal(user: UserResponseDTO): void {
    this.isEditing.set(true);
    this.editingId.set(user.id);
    this.userFormError.set(null);
    this.userForm.reset({
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      password: '',
      role: user.role,
    });
    this.userForm.get('username')?.disable();
    this.userForm.get('password')?.clearValidators();
    this.userForm.get('password')?.updateValueAndValidity();
    this.isUserModalOpen.set(true);
  }

  protected closeUserModal(): void {
    this.isUserModalOpen.set(false);
    this.editingId.set(null);
    this.userFormError.set(null);
  }

  protected onSaveUser(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    this.submittingUser.set(true);
    this.userFormError.set(null);

    const val = this.userForm.getRawValue();

    if (this.isEditing()) {
      const id = this.editingId();
      if (!id) return;

      const req: UserUpdateRequest = {
        email: val.email.trim(),
        fullName: val.fullName.trim(),
        role: val.role,
      };

      this.userSvc.update(id, req).subscribe({
        next: () => {
          this.submittingUser.set(false);
          this.closeUserModal();
          this.loadUsers(this.page()?.pageNumber ?? 0);
          this.entitlements.refreshEntitlements();
          this.actionMessage.set('Usuario actualizado exitosamente.');
          setTimeout(() => this.actionMessage.set(null), 4000);
        },
        error: (err) => {
          this.submittingUser.set(false);
          this.userFormError.set(this.extractErrorMessage(err, 'Error al actualizar el usuario'));
        },
      });
    } else {
      const req: UserCreateRequest = {
        username: (val.username || '').trim(),
        email: (val.email || '').trim().toLowerCase(),
        fullName: (val.fullName || '').trim(),
        password: val.password || '',
        role: val.role || 'ROLE_PLANNER',
      };

      this.userSvc.create(req).subscribe({
        next: () => {
          this.submittingUser.set(false);
          this.closeUserModal();
          this.loadUsers(0);
          this.entitlements.refreshEntitlements();
          this.actionMessage.set('Usuario registrado exitosamente.');
          setTimeout(() => this.actionMessage.set(null), 4000);
        },
        error: (err) => {
          this.submittingUser.set(false);
          this.userFormError.set(this.extractErrorMessage(err, 'Error al registrar el usuario'));
        },
      });
    }
  }

  // ── Password Reset Modal ──────────────────────────────────────────
  protected openPasswordModal(user: UserResponseDTO): void {
    this.passwordTargetUser.set(user);
    this.passwordFormError.set(null);
    this.passwordSuccessMsg.set(null);
    this.passwordForm.reset({
      newPassword: '',
    });
    this.isPasswordModalOpen.set(true);
  }

  protected closePasswordModal(): void {
    this.isPasswordModalOpen.set(false);
    this.passwordTargetUser.set(null);
    this.passwordFormError.set(null);
    this.passwordSuccessMsg.set(null);
  }

  protected onSavePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const target = this.passwordTargetUser();
    if (!target) return;

    this.submittingPassword.set(true);
    this.passwordFormError.set(null);

    const req: PasswordResetRequest = {
      newPassword: this.passwordForm.value.newPassword,
    };

    this.userSvc.resetPassword(target.id, req).subscribe({
      next: () => {
        this.submittingPassword.set(false);
        this.passwordSuccessMsg.set('Contraseña actualizada correctamente.');
        setTimeout(() => {
          this.closePasswordModal();
          this.actionMessage.set(`Contraseña de ${target.username} actualizada correctamente.`);
          setTimeout(() => this.actionMessage.set(null), 4000);
        }, 1200);
      },
      error: (err) => {
        this.submittingPassword.set(false);
        this.passwordFormError.set(this.extractErrorMessage(err, 'Error al actualizar la contraseña'));
      },
    });
  }

  // ── Toggle Active Status ──────────────────────────────────────────
  protected onToggleStatus(user: UserResponseDTO): void {
    if (this.isSelf(user)) {
      alert('No puede desactivar o modificar el estado de su propia cuenta de usuario.');
      return;
    }

    const actionText = user.isActive ? 'desactivar' : 'reactivar';
    if (!confirm(`¿Está seguro de que desea ${actionText} la cuenta del usuario "${user.username}"?`)) {
      return;
    }

    this.userSvc.toggleStatus(user.id).subscribe({
      next: (updated) => {
        const stateText = updated.isActive ? 'activado' : 'desactivado';
        this.actionMessage.set(`Usuario "${updated.username}" ${stateText} con éxito.`);
        setTimeout(() => this.actionMessage.set(null), 4000);
        this.loadUsers(this.page()?.pageNumber ?? 0);
        this.entitlements.refreshEntitlements();
      },
      error: (err) => {
        alert(this.extractErrorMessage(err, 'Error al cambiar el estado del usuario'));
      },
    });
  }

  private extractErrorMessage(err: any, fallback: string): string {
    if (!err) return fallback;
    const apiError = err.error?.error;
    if (apiError) {
      if (apiError.details && Array.isArray(apiError.details) && apiError.details.length > 0) {
        return apiError.details.join('. ');
      }
      if (apiError.message) {
        return apiError.message;
      }
    }
    if (err.error?.message) {
      return err.error.message;
    }
    if (typeof err.error === 'string') {
      return err.error;
    }
    return err.message || fallback;
  }
}
