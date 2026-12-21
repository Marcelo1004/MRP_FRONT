import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { PlatformService } from '../../core/services/platform.service';
import { resolveMediaUrl } from '../../core/utils/media.utils';
import { AuthService } from '../../auth/auth.service';
import { ToastService } from '../../shared/toast/toast.service';
import {
  PlatformOrganizationDetail,
  PlatformItem,
  PlatformOrganizationSummary,
} from '../../models/platform.models';
import {
  APP_MODULES,
  MODULE_AVAILABLE_ACTIONS,
  PermissionPreset,
  derivePermissionPreset,
  getActionsForPreset,
  togglePermissionAction,
} from '../../models/permission.models';

type InspectionTab = 'ITEMS' | 'PROFILE' | 'SUPPLIERS' | 'BOM' | 'MPS' | 'INVENTORY' | 'MRP' | 'ORDERS' | 'USERS_ROLES';

@Component({
  selector: 'app-platform-tenant-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './platform-tenant-detail.component.html',
})
export class PlatformTenantDetailComponent implements OnInit {
  readonly resolveMediaUrl = resolveMediaUrl;
  private readonly route = inject(ActivatedRoute);
  protected readonly platformSvc = inject(PlatformService);
  protected readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  orgId = signal<number>(0);
  detail = signal<PlatformOrganizationDetail | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);

  // Active Tab
  activeTab = signal<InspectionTab>('ITEMS');

  // Items Tab State
  items = signal<PlatformItem[]>([]);
  itemsTotal = signal(0);
  itemsPage = signal(0);
  itemsLoading = signal(false);
  itemSearch = signal('');
  itemTypeFilter = signal('ALL');
  itemModerationFilter = signal('ALL');
  itemImageModerationFilter = signal('ALL');
  itemHasImageFilter = signal('ALL');

  // Profile data (Branches & Warehouses)
  branches = signal<any[]>([]);
  warehouses = signal<any[]>([]);

  // Other modules data
  suppliers = signal<any[]>([]);
  boms = signal<any[]>([]);
  mpsList = signal<any[]>([]);
  inventoryStocks = signal<any[]>([]);
  mrpRuns = signal<any[]>([]);
  orders = signal<any[]>([]);
  moduleLoading = signal(false);

  // Evidence Modal State
  evidenceModalItem = signal<PlatformItem | null>(null);
  selectedEvidenceUrl = signal<string | null>(null);
  loadingEvidence = signal<boolean>(false);

  // Supplier filter signals
  supplierSearch = signal('');
  supplierModerationFilter = signal('ALL');

  // BOM filter signals
  bomSearch = signal('');
  bomModerationFilter = signal('ALL');
  inspectingBom = signal<any | null>(null);

  // MPS filter signals
  mpsSearch = signal('');
  mpsModerationFilter = signal('ALL');

  // Moderation Modal State
  isModerationModalOpen = signal(false);
  moderatingItem = signal<PlatformItem | null>(null);
  moderatingBom = signal<any | null>(null);
  moderatingMps = signal<any | null>(null);
  moderatingSupplier = signal<any | null>(null);
  moderationTarget = signal<'ITEM' | 'IMAGE' | 'BOM' | 'MPS' | 'SUPPLIER' | 'PUBLIC_PROFILE'>('ITEM');
  moderationAction = signal<'APPROVE' | 'BLOCK'>('BLOCK');
  moderationReason = signal('');
  isSubmittingModeration = signal(false);

  // ── SuperAdmin Tenant User & Role Signals ─────────────────────────────
  tenantUsers = signal<any[]>([]);
  tenantUsersTotal = signal(0);
  tenantUsersPage = signal(0);
  tenantUsersLoading = signal(false);
  tenantRoles = signal<any[]>([]);

  // User form modal
  isUserModalOpen = signal(false);
  editingUserId = signal<number | null>(null);
  userForm = signal({
    username: '',
    email: '',
    fullName: '',
    role: 'ROLE_PLANNER',
    password: ''
  });

  // Password reset modal
  isPasswordResetModalOpen = signal(false);
  resetPasswordUserId = signal<number | null>(null);
  resetPasswordUsername = signal('');
  resetPasswordInput = signal('');

  // Role form modal
  isRoleModalOpen = signal(false);
  editingRoleId = signal<number | null>(null);
  roleForm = signal({
    name: '',
    description: ''
  });

  // Role permissions modal
  readonly modules = APP_MODULES;
  readonly availableActions = MODULE_AVAILABLE_ACTIONS;
  isRolePermissionsModalOpen = signal(false);
  inspectingRole = signal<any | null>(null);
  rolePermissionsList = signal<any[]>([]);
  rolePresetsMap = signal<Record<string, PermissionPreset>>({});
  roleActionsMap = signal<Record<string, string[]>>({});
  customExpandedMap = signal<Record<string, boolean>>({});
  isSavingRolePermissions = signal(false);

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

  // Header cards direct click filters
  clickCardItems(): void {
    this.itemModerationFilter.set('ALL');
    this.itemImageModerationFilter.set('ALL');
    this.selectTab('ITEMS');
    this.loadItems(0);
  }

  clickCardBlockedItems(): void {
    this.itemModerationFilter.set('BLOCKED_BY_PLATFORM');
    this.itemImageModerationFilter.set('ALL');
    this.selectTab('ITEMS');
    this.loadItems(0);
  }

  clickCardBlockedImages(): void {
    this.itemImageModerationFilter.set('BLOCKED_BY_PLATFORM');
    this.itemModerationFilter.set('ALL');
    this.selectTab('ITEMS');
    this.loadItems(0);
  }

  clickCardBoms(): void {
    this.bomModerationFilter.set('ALL');
    this.selectTab('BOM');
    this.loadBoms();
  }

  clickCardMps(): void {
    this.mpsModerationFilter.set('ALL');
    this.selectTab('MPS');
    this.loadMps();
  }

  clickCardOrders(): void {
    this.selectTab('ORDERS');
    this.loadOrders();
  }

  clickCardUsers(): void {
    if (this.auth.isSuperAdmin()) {
      this.selectTab('USERS_ROLES');
      this.loadTenantUsers(0);
      this.loadTenantRoles();
    }
  }

  viewEvidenceImage(item: PlatformItem): void {
    if (!item.imageUrl) return;
    this.evidenceModalItem.set(item);
    this.loadingEvidence.set(true);
    this.platformSvc.getItemImageEvidence(this.orgId(), item.id).subscribe({
      next: (blob) => {
        this.loadingEvidence.set(false);
        const objectUrl = URL.createObjectURL(blob);
        this.selectedEvidenceUrl.set(objectUrl);
      },
      error: () => {
        this.loadingEvidence.set(false);
        this.selectedEvidenceUrl.set(item.imageUrl || null);
      }
    });
  }

  closeEvidenceModal(): void {
    const url = this.selectedEvidenceUrl();
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
    this.selectedEvidenceUrl.set(null);
    this.evidenceModalItem.set(null);
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.orgId.set(id);
      this.loadOrganizationDetail();
      this.loadItems();
    }
  }

  loadOrganizationDetail(): void {
    this.loading.set(true);
    this.platformSvc.getOrganizationDetail(this.orgId()).subscribe({
      next: (d) => {
        this.detail.set(d);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.error?.message || 'Error al cargar detalles de la empresa.');
      }
    });
  }

  selectTab(tab: InspectionTab): void {
    this.activeTab.set(tab);
    switch (tab) {
      case 'ITEMS':
        if (this.items().length === 0) this.loadItems();
        break;
      case 'PROFILE':
        this.loadProfile();
        break;
      case 'SUPPLIERS':
        this.loadSuppliers();
        break;
      case 'BOM':
        this.loadBoms();
        break;
      case 'MPS':
        this.loadMps();
        break;
      case 'INVENTORY':
        this.loadInventory();
        break;
      case 'MRP':
        this.loadMrpRuns();
        break;
      case 'ORDERS':
        this.loadOrders();
        break;
      case 'USERS_ROLES':
        if (this.tenantUsers().length === 0) this.loadTenantUsers();
        if (this.tenantRoles().length === 0) this.loadTenantRoles();
        break;
    }
  }

  loadItems(page = 0): void {
    this.itemsLoading.set(true);
    this.itemsPage.set(page);

    const type = this.itemTypeFilter() !== 'ALL' ? this.itemTypeFilter() : undefined;
    const mod = this.itemModerationFilter() !== 'ALL' ? this.itemModerationFilter() : undefined;
    const imgMod = this.itemImageModerationFilter() !== 'ALL' ? this.itemImageModerationFilter() : undefined;
    let hasImg: boolean | undefined = undefined;
    if (this.itemHasImageFilter() === 'WITH_IMAGE') hasImg = true;
    if (this.itemHasImageFilter() === 'WITHOUT_IMAGE') hasImg = false;

    this.platformSvc.getItems(this.orgId(), {
      search: this.itemSearch().trim() || undefined,
      itemType: type,
      moderationStatus: mod,
      imageModerationStatus: imgMod,
      hasImage: hasImg,
      page,
      size: 15,
    }).subscribe({
      next: (resp) => {
        this.items.set(resp.content || []);
        this.itemsTotal.set(resp.totalElements || 0);
        this.itemsLoading.set(false);
      },
      error: (err) => {
        this.itemsLoading.set(false);
        this.toast.show('error', err?.error?.error?.message || 'Error al cargar artículos de la empresa.');
      }
    });
  }

  loadProfile(): void {
    this.moduleLoading.set(true);
    this.platformSvc.getBranches(this.orgId()).subscribe({
      next: (b) => this.branches.set(b),
      error: () => {}
    });
    this.platformSvc.getWarehouses(this.orgId()).subscribe({
      next: (w) => {
        this.warehouses.set(w);
        this.moduleLoading.set(false);
      },
      error: () => this.moduleLoading.set(false)
    });
  }

  loadSuppliers(): void {
    this.moduleLoading.set(true);
    this.platformSvc.getSuppliers(this.orgId(), {
      search: this.supplierSearch(),
      moderationStatus: this.supplierModerationFilter() === 'ALL' ? undefined : this.supplierModerationFilter(),
      page: 0,
      size: 50
    }).subscribe({
      next: (resp) => {
        this.suppliers.set(resp.content || []);
        this.moduleLoading.set(false);
      },
      error: () => this.moduleLoading.set(false)
    });
  }

  loadBoms(): void {
    this.moduleLoading.set(true);
    this.platformSvc.getBoms(this.orgId(), {
      search: this.bomSearch(),
      moderationStatus: this.bomModerationFilter() === 'ALL' ? undefined : this.bomModerationFilter(),
      page: 0,
      size: 50
    }).subscribe({
      next: (resp) => {
        this.boms.set(resp.content || []);
        this.moduleLoading.set(false);
      },
      error: () => this.moduleLoading.set(false)
    });
  }

  loadMps(): void {
    this.moduleLoading.set(true);
    this.platformSvc.getMps(this.orgId(), {
      search: this.mpsSearch().trim() || undefined,
      moderationStatus: this.mpsModerationFilter() !== 'ALL' ? this.mpsModerationFilter() : undefined,
      page: 0,
      size: 50
    }).subscribe({
      next: (resp) => {
        this.mpsList.set(resp.content || []);
        this.moduleLoading.set(false);
      },
      error: () => this.moduleLoading.set(false)
    });
  }

  loadInventory(): void {
    this.moduleLoading.set(true);
    this.platformSvc.getInventory(this.orgId(), 0, 50).subscribe({
      next: (resp) => {
        this.inventoryStocks.set(resp.content || []);
        this.moduleLoading.set(false);
      },
      error: () => this.moduleLoading.set(false)
    });
  }

  loadMrpRuns(): void {
    this.moduleLoading.set(true);
    this.platformSvc.getMrpRuns(this.orgId(), 0, 50).subscribe({
      next: (resp) => {
        this.mrpRuns.set(resp.content || []);
        this.moduleLoading.set(false);
      },
      error: () => this.moduleLoading.set(false)
    });
  }

  loadOrders(): void {
    this.moduleLoading.set(true);
    this.platformSvc.getCustomerOrders(this.orgId(), 0, 50).subscribe({
      next: (resp) => {
        this.orders.set(resp.content || []);
        this.moduleLoading.set(false);
      },
      error: () => this.moduleLoading.set(false)
    });
  }

  // ── Moderation Actions ─────────────────────────────────────────────

  openModerationModal(
    entity: any,
    target: 'ITEM' | 'IMAGE' | 'BOM' | 'MPS' | 'SUPPLIER' | 'PUBLIC_PROFILE',
    action: 'APPROVE' | 'BLOCK'
  ): void {
    this.moderationTarget.set(target);
    this.moderationAction.set(action);
    this.moderationReason.set('');
    this.moderatingItem.set(null);
    this.moderatingBom.set(null);
    this.moderatingMps.set(null);
    this.moderatingSupplier.set(null);

    if (target === 'ITEM' || target === 'IMAGE') {
      this.moderatingItem.set(entity);
    } else if (target === 'BOM') {
      this.moderatingBom.set(entity);
    } else if (target === 'MPS') {
      this.moderatingMps.set(entity);
    } else if (target === 'SUPPLIER') {
      this.moderatingSupplier.set(entity);
    }
    this.isModerationModalOpen.set(true);
  }

  inspectBom(bom: any): void {
    this.inspectingBom.set(bom);
  }

  closeInspectBom(): void {
    this.inspectingBom.set(null);
  }

  closeModerationModal(): void {
    this.isModerationModalOpen.set(false);
    this.moderatingItem.set(null);
    this.moderatingBom.set(null);
    this.moderatingMps.set(null);
    this.moderatingSupplier.set(null);
    this.moderationReason.set('');
    this.isSubmittingModeration.set(false);
  }

  confirmModeration(): void {
    const action = this.moderationAction();
    const target = this.moderationTarget();
    const reason = this.moderationReason().trim();

    if (action === 'BLOCK' && !reason) {
      this.toast.show('warning', 'Debe indicar el motivo del bloqueo por moderación.');
      return;
    }

    this.isSubmittingModeration.set(true);

    if (target === 'ITEM') {
      const item = this.moderatingItem();
      if (!item) return;
      this.platformSvc.moderateItem(this.orgId(), item.id, action, reason).subscribe({
        next: (updated) => {
          this.isSubmittingModeration.set(false);
          this.closeModerationModal();
          this.toast.show(
            action === 'BLOCK' ? 'warning' : 'success',
            `Artículo "${updated.name}" ${action === 'BLOCK' ? 'bloqueado' : 'aprobado'} por moderación.`
          );
          this.loadItems(this.itemsPage());
          this.loadOrganizationDetail();
        },
        error: (err) => {
          this.isSubmittingModeration.set(false);
          this.toast.show('error', err?.error?.error?.message || 'Error al moderar el artículo.');
        }
      });
    } else if (target === 'IMAGE') {
      const item = this.moderatingItem();
      if (!item) return;
      this.platformSvc.moderateItemImage(this.orgId(), item.id, action, reason).subscribe({
        next: (updated) => {
          this.isSubmittingModeration.set(false);
          this.closeModerationModal();
          this.toast.show(
            action === 'BLOCK' ? 'warning' : 'success',
            `Imagen de "${updated.name}" ${action === 'BLOCK' ? 'bloqueada' : 'aprobada'} por moderación.`
          );
          this.loadItems(this.itemsPage());
          this.loadOrganizationDetail();
        },
        error: (err) => {
          this.isSubmittingModeration.set(false);
          this.toast.show('error', err?.error?.error?.message || 'Error al moderar la imagen.');
        }
      });
    } else if (target === 'BOM') {
      const bom = this.moderatingBom();
      if (!bom) return;
      this.platformSvc.moderateBom(this.orgId(), bom.id, action, reason).subscribe({
        next: (updated) => {
          this.isSubmittingModeration.set(false);
          this.closeModerationModal();
          this.toast.show(
            action === 'BLOCK' ? 'warning' : 'success',
            `Receta BOM "${updated.code}" ${action === 'BLOCK' ? 'bloqueada' : 'aprobada'} por moderación.`
          );
          this.loadBoms();
          this.loadOrganizationDetail();
        },
        error: (err) => {
          this.isSubmittingModeration.set(false);
          this.toast.show('error', err?.error?.error?.message || 'Error al moderar la receta BOM.');
        }
      });
    } else if (target === 'MPS') {
      const mps = this.moderatingMps();
      if (!mps) return;
      this.platformSvc.moderateMps(this.orgId(), mps.id, action, reason).subscribe({
        next: (updated) => {
          this.isSubmittingModeration.set(false);
          this.closeModerationModal();
          this.toast.show(
            action === 'BLOCK' ? 'warning' : 'success',
            `Plan MPS "${updated.planName || updated.code}" ${action === 'BLOCK' ? 'bloqueado' : 'aprobado'} por moderación.`
          );
          this.loadMps();
          this.loadOrganizationDetail();
        },
        error: (err) => {
          this.isSubmittingModeration.set(false);
          this.toast.show('error', err?.error?.error?.message || 'Error al moderar el plan MPS.');
        }
      });
    } else if (target === 'SUPPLIER') {
      const supplier = this.moderatingSupplier();
      if (!supplier) return;
      this.platformSvc.moderateSupplier(this.orgId(), supplier.id, action, reason).subscribe({
        next: (updated) => {
          this.isSubmittingModeration.set(false);
          this.closeModerationModal();
          this.toast.show(
            action === 'BLOCK' ? 'warning' : 'success',
            `Proveedor "${updated.name}" ${action === 'BLOCK' ? 'bloqueado' : 'aprobado'} por moderación.`
          );
          this.loadSuppliers();
          this.loadOrganizationDetail();
        },
        error: (err) => {
          this.isSubmittingModeration.set(false);
          this.toast.show('error', err?.error?.error?.message || 'Error al moderar el proveedor.');
        }
      });
    } else if (target === 'PUBLIC_PROFILE') {
      this.platformSvc.moderatePublicProfile(this.orgId(), action, reason).subscribe({
        next: () => {
          this.isSubmittingModeration.set(false);
          this.closeModerationModal();
          this.toast.show(
            action === 'BLOCK' ? 'warning' : 'success',
            `Perfil público ${action === 'BLOCK' ? 'bloqueado y ocultado del directorio' : 'aprobado'} por moderación.`
          );
          this.loadOrganizationDetail();
        },
        error: (err) => {
          this.isSubmittingModeration.set(false);
          this.toast.show('error', err?.error?.error?.message || 'Error al moderar el perfil público.');
        }
      });
    }
  }

  // ── SuperAdmin Tenant Users & Roles ─────────────────────────────────

  loadTenantUsers(page = 0): void {
    this.tenantUsersLoading.set(true);
    this.tenantUsersPage.set(page);
    this.platformSvc.getTenantUsers(this.orgId(), page, 20).subscribe({
      next: (resp) => {
        this.tenantUsers.set(resp.content || []);
        this.tenantUsersTotal.set(resp.totalElements || 0);
        this.tenantUsersLoading.set(false);
      },
      error: (err) => {
        this.tenantUsersLoading.set(false);
        this.toast.show('error', err?.error?.error?.message || 'Error al listar usuarios de la empresa.');
      }
    });
  }

  loadTenantRoles(): void {
    this.platformSvc.getTenantRoles(this.orgId()).subscribe({
      next: (roles) => this.tenantRoles.set((roles || []).filter((r: any) => r.name !== 'ROLE_SUPERADMIN' && r.name !== 'ROLE_MODERATOR')),
      error: (err) => this.toast.show('error', err?.error?.error?.message || 'Error al cargar roles.')
    });
  }

  openCreateUserModal(): void {
    this.editingUserId.set(null);
    this.userForm.set({
      username: '',
      email: '',
      fullName: '',
      role: 'ROLE_PLANNER',
      password: ''
    });
    this.isUserModalOpen.set(true);
  }

  openEditUserModal(user: any): void {
    this.editingUserId.set(user.id);
    this.userForm.set({
      username: user.username,
      email: user.email,
      fullName: user.fullName || '',
      role: user.role || (user.roles && user.roles[0]?.name) || 'ROLE_PLANNER',
      password: ''
    });
    this.isUserModalOpen.set(true);
  }

  closeUserModal(): void {
    this.isUserModalOpen.set(false);
    this.editingUserId.set(null);
  }

  saveUser(): void {
    const f = this.userForm();
    if (!f.email || (!this.editingUserId() && (!f.username || !f.password))) {
      this.toast.show('warning', 'Complete todos los campos obligatorios del usuario.');
      return;
    }

    if (f.role === 'ROLE_SUPERADMIN' || f.role === 'ROLE_MODERATOR') {
      this.toast.show('error', 'No se puede asignar roles de plataforma (ROLE_SUPERADMIN, ROLE_MODERATOR) como roles de empresa.');
      return;
    }

    if (this.editingUserId()) {
      this.platformSvc.updateTenantUser(this.orgId(), this.editingUserId()!, {
        email: f.email,
        fullName: f.fullName,
        role: f.role
      }).subscribe({
        next: () => {
          this.toast.show('success', 'Usuario actualizado exitosamente.');
          this.closeUserModal();
          this.loadTenantUsers(this.tenantUsersPage());
        },
        error: (err) => this.toast.show('error', err?.error?.error?.message || 'Error al actualizar usuario.')
      });
    } else {
      this.platformSvc.createTenantUser(this.orgId(), {
        username: f.username,
        email: f.email,
        fullName: f.fullName,
        role: f.role,
        password: f.password
      }).subscribe({
        next: () => {
          this.toast.show('success', 'Usuario creado exitosamente para el tenant.');
          this.closeUserModal();
          this.loadTenantUsers(0);
          this.loadOrganizationDetail();
        },
        error: (err) => this.toast.show('error', err?.error?.error?.message || 'Error al crear usuario.')
      });
    }
  }

  toggleTenantUserStatus(user: any): void {
    this.platformSvc.toggleTenantUserStatus(this.orgId(), user.id).subscribe({
      next: (updated) => {
        this.toast.show('success', `Usuario ${updated.isActive ? 'activado' : 'desactivado'} correctamente.`);
        this.loadTenantUsers(this.tenantUsersPage());
      },
      error: (err) => this.toast.show('error', err?.error?.error?.message || 'Error al modificar estado del usuario.')
    });
  }

  openResetPasswordModal(user: any): void {
    this.resetPasswordUserId.set(user.id);
    this.resetPasswordUsername.set(user.username);
    this.resetPasswordInput.set('');
    this.isPasswordResetModalOpen.set(true);
  }

  closeResetPasswordModal(): void {
    this.isPasswordResetModalOpen.set(false);
    this.resetPasswordUserId.set(null);
    this.resetPasswordInput.set('');
  }

  confirmResetPassword(): void {
    const pw = this.resetPasswordInput().trim();
    if (pw.length < 6) {
      this.toast.show('warning', 'La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    this.platformSvc.resetTenantUserPassword(this.orgId(), this.resetPasswordUserId()!, pw).subscribe({
      next: () => {
        this.toast.show('success', 'Contraseña restablecida exitosamente.');
        this.closeResetPasswordModal();
      },
      error: (err) => this.toast.show('error', err?.error?.error?.message || 'Error al restablecer contraseña.')
    });
  }

  openCreateRoleModal(): void {
    this.editingRoleId.set(null);
    this.roleForm.set({ name: '', description: '' });
    this.isRoleModalOpen.set(true);
  }

  openEditRoleModal(role: any): void {
    this.editingRoleId.set(role.id);
    this.roleForm.set({ name: role.name, description: role.description || '' });
    this.isRoleModalOpen.set(true);
  }

  closeRoleModal(): void {
    this.isRoleModalOpen.set(false);
    this.editingRoleId.set(null);
  }

  saveRole(): void {
    const f = this.roleForm();
    if (!this.editingRoleId() && !f.name) {
      this.toast.show('warning', 'El nombre del rol es requerido.');
      return;
    }

    const rawName = f.name.trim().toUpperCase();
    const normalized = rawName.startsWith('ROLE_') ? rawName : `ROLE_${rawName}`;
    if (normalized === 'ROLE_SUPERADMIN' || normalized === 'ROLE_MODERATOR') {
      this.toast.show('error', 'No se puede crear ni asignar roles reservados de plataforma (ROLE_SUPERADMIN, ROLE_MODERATOR).');
      return;
    }

    if (this.editingRoleId()) {
      this.platformSvc.updateTenantRole(this.orgId(), this.editingRoleId()!, { description: f.description }).subscribe({
        next: () => {
          this.toast.show('success', 'Rol actualizado correctamente.');
          this.closeRoleModal();
          this.loadTenantRoles();
        },
        error: (err) => this.toast.show('error', err?.error?.error?.message || 'Error al actualizar rol.')
      });
    } else {
      this.platformSvc.createTenantRole(this.orgId(), { name: f.name, description: f.description }).subscribe({
        next: () => {
          this.toast.show('success', 'Rol personalizado creado exitosamente.');
          this.closeRoleModal();
          this.loadTenantRoles();
        },
        error: (err) => this.toast.show('error', err?.error?.error?.message || 'Error al crear rol.')
      });
    }
  }

  openRolePermissionsModal(role: any): void {
    this.inspectingRole.set(role);
    this.platformSvc.getTenantRolePermissions(this.orgId(), role.id).subscribe({
      next: (resp) => {
        const presets: Record<string, PermissionPreset> = {};
        const actions: Record<string, string[]> = {};
        const expanded: Record<string, boolean> = {};

        for (const m of this.modules) {
          const perm = (resp.permissions || []).find((p: any) => p.module === m.code);
          let acts = perm?.actions && perm.actions.length > 0 ? [...perm.actions] : [];
          if (acts.length === 0 && perm) {
            if (perm.access === 'WRITE') {
              acts = (this.availableActions[m.code] || []).map((a) => a.code);
            } else if (perm.access === 'READ') {
              acts = ['VIEW'];
            }
          }
          actions[m.code] = acts;
          const preset = derivePermissionPreset(m.code, acts);
          presets[m.code] = preset;
          expanded[m.code] = preset === 'CUSTOM';
        }

        this.roleActionsMap.set(actions);
        this.rolePresetsMap.set(presets);
        this.customExpandedMap.set(expanded);
        this.isRolePermissionsModalOpen.set(true);
      },
      error: (err) => this.toast.show('error', err?.error?.error?.message || 'Error al cargar permisos del rol.')
    });
  }

  closeRolePermissionsModal(): void {
    this.isRolePermissionsModalOpen.set(false);
    this.inspectingRole.set(null);
    this.roleActionsMap.set({});
    this.rolePresetsMap.set({});
    this.customExpandedMap.set({});
  }

  setRolePreset(moduleCode: string, preset: PermissionPreset): void {
    const role = this.inspectingRole();
    if (!role) return;

    if (this.isRoleAdminProtected(moduleCode) && preset !== 'WRITE') {
      this.toast.show('warning', 'Los permisos de Administración no pueden reducirse para el rol Administrador.');
      return;
    }

    const currentActions = { ...this.roleActionsMap() };
    const currentPresets = { ...this.rolePresetsMap() };
    const currentExpanded = { ...this.customExpandedMap() };

    const acts = getActionsForPreset(moduleCode, preset, currentActions[moduleCode]);
    currentActions[moduleCode] = acts;
    currentPresets[moduleCode] = preset;
    if (preset === 'CUSTOM') {
      currentExpanded[moduleCode] = true;
    } else {
      currentExpanded[moduleCode] = false;
    }

    this.roleActionsMap.set(currentActions);
    this.rolePresetsMap.set(currentPresets);
    this.customExpandedMap.set(currentExpanded);
  }

  toggleRoleAction(moduleCode: string, actionCode: string): void {
    const role = this.inspectingRole();
    if (!role) return;

    if (this.isRoleAdminProtected(moduleCode)) {
      this.toast.show('warning', 'Los permisos de Administración no pueden reducirse para el rol Administrador.');
      return;
    }

    const currentActions = { ...this.roleActionsMap() };
    const updated = togglePermissionAction(moduleCode, actionCode, currentActions[moduleCode] || []);
    currentActions[moduleCode] = updated;

    const currentPresets = { ...this.rolePresetsMap() };
    currentPresets[moduleCode] = derivePermissionPreset(moduleCode, updated);

    const currentExpanded = { ...this.customExpandedMap() };
    currentExpanded[moduleCode] = true;

    this.roleActionsMap.set(currentActions);
    this.rolePresetsMap.set(currentPresets);
    this.customExpandedMap.set(currentExpanded);
  }

  isRoleActionChecked(moduleCode: string, actionCode: string): boolean {
    return this.roleActionsMap()[moduleCode]?.includes(actionCode) ?? false;
  }

  isRoleCustomOpen(moduleCode: string): boolean {
    return this.customExpandedMap()[moduleCode] || this.rolePresetsMap()[moduleCode] === 'CUSTOM';
  }

  isRoleAdminProtected(moduleCode: string): boolean {
    return this.inspectingRole()?.name === 'ROLE_ADMIN' && (moduleCode === 'USERS' || moduleCode === 'ORGANIZATION');
  }

  saveRolePermissions(): void {
    const role = this.inspectingRole();
    if (!role) return;

    this.isSavingRolePermissions.set(true);
    const actionsState = this.roleActionsMap();
    const list = this.modules.map((m) => {
      const acts = actionsState[m.code] || [];
      let level = 'HIDDEN';
      if (acts.includes('VIEW')) {
        level = acts.length === 1 && acts[0] === 'VIEW' ? 'READ' : 'WRITE';
      }
      return {
        module: m.code,
        access: level,
        actions: acts
      };
    });

    this.platformSvc.updateTenantRolePermissions(this.orgId(), role.id, list).subscribe({
      next: () => {
        this.isSavingRolePermissions.set(false);
        this.toast.show('success', 'Permisos del rol guardados exitosamente.');
        this.closeRolePermissionsModal();
      },
      error: (err) => {
        this.isSavingRolePermissions.set(false);
        this.toast.show('error', err?.error?.error?.message || 'Error al guardar permisos.');
      }
    });
  }
}
