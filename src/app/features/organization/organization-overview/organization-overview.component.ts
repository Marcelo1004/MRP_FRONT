import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { OrganizationService } from '../../../core/services/organization.service';
import { PublicPlanService } from '../../../core/services/public-plan.service';
import { TenantService } from '../../../core/services/tenant.service';
import { AuthService } from '../../../auth/auth.service';
import { PlanEntitlementService } from '../../../core/services/plan-entitlement.service';
import { BusinessImageService } from '../../../core/services/business-image.service';
import { ImageCropperModalComponent } from '../../../shared/image-cropper/image-cropper-modal.component';
import { StoreLocationMapComponent } from '../../../shared/store-location-map/store-location-map.component';
import { resolveMediaUrl } from '../../../core/utils/media.utils';
import { DEFAULT_AVATARS, DEFAULT_BANNERS } from '../../../core/utils/store-presets';
import {
  OrganizationUsageResponse,
  ResourceUsage,
  SubscriptionHistory
} from '../../../models/organization.models';
import { PublicPlan, PublicPlanPriceOption } from '../../../models/public.models';
import {
  TenantSettings,
  TenantSettingsUpdateRequest,
  TenantUnitOfMeasure,
  TenantUnitOfMeasureRequest
} from '../../../models/tenant.models';

interface UsageCard {
  key: 'branches' | 'warehouses' | 'products' | 'suppliers' | 'users';
  label: string;
  hint: string;
  usage: ResourceUsage;
}

@Component({
  selector: 'app-organization-overview',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe, ReactiveFormsModule, ImageCropperModalComponent, StoreLocationMapComponent],
  templateUrl: './organization-overview.component.html',
})
export class OrganizationOverviewComponent implements OnInit {
  protected readonly resolveMediaUrl = resolveMediaUrl;
  protected readonly defaultAvatars = DEFAULT_AVATARS;
  protected readonly defaultBanners = DEFAULT_BANNERS;

  private readonly fb = inject(FormBuilder);
  private readonly orgSvc = inject(OrganizationService);
  private readonly publicPlanSvc = inject(PublicPlanService);
  private readonly tenantSvc = inject(TenantService);
  private readonly businessImageService = inject(BusinessImageService);
  protected readonly authSvc = inject(AuthService);
  protected readonly entitlementSvc = inject(PlanEntitlementService);

  // ── Signals de Recorte y Carga de Imágenes de la Tienda ────────
  protected readonly showModalCropper = signal(false);
  protected readonly modalCropperImageSrc = signal<string | null>(null);
  protected readonly modalCropperType = signal<'LOGO' | 'BANNER'>('LOGO');
  protected readonly modalCropperTitle = signal<string>('');
  protected readonly uploadingLogo = signal(false);
  protected readonly uploadingBanner = signal(false);

  // ── Pestaña Activa ─────────────────────────────────────────────
  protected readonly activeTab = signal<'plan' | 'settings' | 'uom' | 'payments'>('plan');

  // ── Estado de Pagos y QR Personalizado de la Tienda ────────────
  protected readonly loadingPayment = signal(false);
  protected readonly savingPayment = signal(false);
  protected readonly uploadingQr = signal(false);
  protected readonly qrPreviewUrl = signal<string | null>(null);
  protected readonly selectedQrFile = signal<File | null>(null);
  protected readonly paymentSuccess = signal<string | null>(null);
  protected readonly paymentError = signal<string | null>(null);
  protected readonly enabledPaymentMethods = signal<string[]>(['QR_BANK', 'BANK_TRANSFER', 'GATEWAY_CARD', 'CASH_ON_DELIVERY']);
  protected readonly cardAccountValue = signal<string>('');
  protected readonly accountNumberValue = signal<string>('');
  protected readonly accountsMatch = computed(() => {
    const c = (this.cardAccountValue() || '').replace(/[\s-]+/g, '').toUpperCase();
    const a = (this.accountNumberValue() || '').replace(/[\s-]+/g, '').toUpperCase();
    if (!c && !a) return true;
    return c.length > 0 && a.length > 0 && c === a;
  });
  protected readonly onlinePaymentsEnabled = computed(() => {
    const qr = (this.qrPreviewUrl() || '').trim();
    const card = (this.cardAccountValue() || '').trim();
    return qr.length > 0 && card.length > 0 && this.accountsMatch();
  });

  protected paymentForm: FormGroup = this.fb.group({
    qrUrl: [''],
    cardAccount: [''],
    bankName: [''],
    accountNumber: [''],
    accountHolder: [''],
    instructions: [''],
  });

  // ── Signals de Estado SaaS / Plan ──────────────────────────────
  protected readonly data = signal<OrganizationUsageResponse | null>(null);
  protected readonly availablePlans = signal<PublicPlan[]>([]);
  protected readonly subscriptions = signal<SubscriptionHistory[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  // ── Modales de Cambio de Plan (Flujo 4 Pasos) ──────────────────
  protected readonly showConfirmModal = signal(false);
  protected readonly showDowngradeModal = signal(false);
  protected readonly showSuccessModal = signal(false);
  protected readonly selectedPlan = signal<PublicPlan | null>(null);
  protected readonly selectedPriceOption = signal<PublicPlanPriceOption | null>(null);
  protected readonly downgradeViolations = signal<string[]>([]);
  protected readonly actionLoading = signal(false);

  // ── Estado de Configuración del Tenant (Settings) ──────────────
  protected readonly tenantSettings = signal<TenantSettings | null>(null);
  protected readonly loadingSettings = signal(false);
  protected readonly savingSettings = signal(false);
  protected readonly settingsSuccess = signal<string | null>(null);
  protected readonly settingsError = signal<string | null>(null);

  protected settingsForm: FormGroup = this.fb.group({
    legalName: ['', [Validators.required, Validators.maxLength(160)]],
    tradeName: ['', [Validators.maxLength(160)]],
    nit: ['', [Validators.maxLength(40)]],
    manufacturingSector: ['', [Validators.maxLength(120)]],
    currency: ['USD', [Validators.required, Validators.pattern(/^[A-Z]{3}$/)]],
    timezone: ['America/La_Paz', [Validators.required]],
    dateFormat: ['YYYY-MM-DD', [Validators.required]],
    address: ['', [Validators.maxLength(500)]],
    latitude: [null as number | null],
    longitude: [null as number | null],
    mapsUrl: ['', [Validators.maxLength(500)]],
    logoUrl: ['', [Validators.maxLength(500)]],
    bannerUrl: ['', [Validators.maxLength(500)]],
  });

  // ── Estado de Unidades de Medida (UOM) ─────────────────────────
  protected readonly unitsOfMeasure = signal<TenantUnitOfMeasure[]>([]);
  protected readonly loadingUom = signal(false);
  protected readonly savingUom = signal(false);
  protected readonly uomSuccess = signal<string | null>(null);
  protected readonly uomError = signal<string | null>(null);
  protected readonly showUomModal = signal(false);
  protected readonly editingUomId = signal<number | null>(null);

  protected uomForm: FormGroup = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(20)]],
    name: ['', [Validators.required, Validators.maxLength(80)]],
    symbol: ['', [Validators.maxLength(10)]],
    description: ['', [Validators.maxLength(255)]],
  });

  // ── Propiedades Computadas ─────────────────────────────────────
  protected readonly isAdmin = computed(() => this.authSvc.isAdmin() || this.authSvc.canWrite('ORGANIZATION'));

  ngOnInit(): void {
    this.load();
    if (this.isAdmin()) {
      this.loadSettings();
      this.loadUnitsOfMeasure();
      this.loadPaymentConfig();
    }
  }

  protected loadPaymentConfig(): void {
    this.loadingPayment.set(true);
    this.tenantSvc.getPaymentConfig().subscribe({
      next: cfg => {
        this.loadingPayment.set(false);
        this.paymentForm.patchValue({
          qrUrl: cfg?.qrUrl || '',
          cardAccount: cfg?.cardAccount || '',
          bankName: cfg?.bankName || '',
          accountNumber: cfg?.accountNumber || '',
          accountHolder: cfg?.accountHolder || '',
          instructions: cfg?.instructions || '',
        });
        this.qrPreviewUrl.set(cfg?.qrUrl || null);
        this.cardAccountValue.set(cfg?.cardAccount || '');
        this.accountNumberValue.set(cfg?.accountNumber || '');
        this.enabledPaymentMethods.set(cfg?.enabledMethods?.length ? cfg.enabledMethods : ['QR_BANK', 'BANK_TRANSFER', 'GATEWAY_CARD', 'CASH_ON_DELIVERY']);
      },
      error: () => this.loadingPayment.set(false),
    });
  }

  protected togglePaymentMethod(method: string): void {
    const current = this.enabledPaymentMethods();
    if (current.includes(method)) {
      if (current.length <= 1) {
        this.paymentError.set('Debe mantener al menos un método de pago habilitado.');
        return;
      }
      this.enabledPaymentMethods.set(current.filter(m => m !== method));
    } else {
      this.enabledPaymentMethods.set([...current, method]);
    }
    this.paymentError.set(null);
  }

  protected onQrFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.paymentError.set('Formato no permitido. Use JPG, PNG o WEBP.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      this.paymentError.set('El archivo supera el límite de 25 MB.');
      return;
    }
    this.paymentError.set(null);
    this.selectedQrFile.set(file);
    this.qrPreviewUrl.set(URL.createObjectURL(file));
  }

  protected savePaymentConfig(): void {
    const rawCard = (this.paymentForm.get('cardAccount')?.value || '').toString().trim();
    const rawAcc = (this.paymentForm.get('accountNumber')?.value || '').toString().trim();
    this.cardAccountValue.set(rawCard);
    this.accountNumberValue.set(rawAcc);
    if (!this.accountsMatch()) {
      this.paymentError.set('El Número de Tarjeta / Cuenta Destino y el Número de Cuenta deben coincidir exactamente.');
      return;
    }

    this.savingPayment.set(true);
    this.paymentError.set(null);
    this.paymentSuccess.set(null);

    const file = this.selectedQrFile();
    const doSaveFields = (qrUrl?: string | null) => {
      const v = this.paymentForm.getRawValue();
      this.tenantSvc.updatePaymentConfig({
        qrUrl: qrUrl ?? (v.qrUrl || null),
        cardAccount: v.cardAccount || null,
        bankName: v.bankName || null,
        accountNumber: v.accountNumber || null,
        accountHolder: v.accountHolder || null,
        instructions: v.instructions || null,
        enabledMethods: this.enabledPaymentMethods(),
      }).subscribe({
        next: saved => {
          this.savingPayment.set(false);
          this.selectedQrFile.set(null);
          this.qrPreviewUrl.set(saved?.qrUrl || null);
          this.paymentForm.patchValue({ qrUrl: saved?.qrUrl || '' });
          this.paymentSuccess.set('Configuración de pagos y QR guardada correctamente.');
        },
        error: err => {
          this.savingPayment.set(false);
          this.paymentError.set(err?.error?.error?.message || 'No se pudo guardar la configuración de pagos.');
        }
      });
    };

    if (file) {
      this.uploadingQr.set(true);
      this.tenantSvc.uploadPaymentQr(file).subscribe({
        next: cfg => {
          this.uploadingQr.set(false);
          doSaveFields(cfg?.qrUrl || null);
        },
        error: err => {
          this.uploadingQr.set(false);
          this.savingPayment.set(false);
          this.paymentError.set(err?.error?.error?.message || 'Error al subir la imagen QR.');
        }
      });
    } else {
      doSaveFields();
    }
  }

  protected resolveQrPreview(url?: string | null): string {
    if (!url) return '';
    if (url.startsWith('blob:') || url.startsWith('data:')) return url;
    return this.resolveMediaUrl(url);
  }

  // ── Métodos para Flujo de Subida y Recorte de Logo y Portada ───
  protected onLogoFileSelected(event: any): void {
    const file = event.target.files?.[0];
    if (file) {
      this.modalCropperImageSrc.set(URL.createObjectURL(file));
      this.modalCropperType.set('LOGO');
      this.modalCropperTitle.set('Ajustar y Recortar Logotipo Comercial (1:1)');
      this.showModalCropper.set(true);
      event.target.value = '';
    }
  }

  protected onBannerFileSelected(event: any): void {
    const file = event.target.files?.[0];
    if (file) {
      this.modalCropperImageSrc.set(URL.createObjectURL(file));
      this.modalCropperType.set('BANNER');
      this.modalCropperTitle.set('Ajustar y Recortar Portada / Banner (16:5)');
      this.showModalCropper.set(true);
      event.target.value = '';
    }
  }

  protected onModalImageCropped(croppedFile: File): void {
    this.showModalCropper.set(false);
    this.modalCropperImageSrc.set(null);

    const type = this.modalCropperType();
    if (type === 'LOGO') {
      this.uploadingLogo.set(true);
      this.businessImageService.uploadImage(croppedFile, 'LOGO').subscribe({
        next: (url) => {
          this.uploadingLogo.set(false);
          this.settingsForm.patchValue({ logoUrl: url });
        },
        error: (err) => {
          this.uploadingLogo.set(false);
          this.settingsError.set(err.message || 'Error al subir el logotipo');
        }
      });
    } else {
      this.uploadingBanner.set(true);
      this.businessImageService.uploadImage(croppedFile, 'BANNER').subscribe({
        next: (url) => {
          this.uploadingBanner.set(false);
          this.settingsForm.patchValue({ bannerUrl: url });
        },
        error: (err) => {
          this.uploadingBanner.set(false);
          this.settingsError.set(err.message || 'Error al subir la portada');
        }
      });
    }
  }

  protected onModalCropCancelled(): void {
    this.showModalCropper.set(false);
    this.modalCropperImageSrc.set(null);
  }

  protected setPresetLogo(url: string): void {
    this.settingsForm.patchValue({ logoUrl: url });
  }

  protected setPresetBanner(url: string): void {
    this.settingsForm.patchValue({ bannerUrl: url });
  }

  protected setActiveTab(tab: 'plan' | 'settings' | 'uom' | 'payments'): void {
    this.activeTab.set(tab);
    if (tab === 'payments') {
      this.loadPaymentConfig();
    }
    if (tab === 'settings' && !this.tenantSettings() && !this.loadingSettings()) {
      this.loadSettings();
    } else if (tab === 'uom' && this.unitsOfMeasure().length === 0 && !this.loadingUom()) {
      this.loadUnitsOfMeasure();
    }
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);

    // Cargar información de uso y organización
    this.orgSvc.getCurrent().subscribe({
      next: (d) => {
        this.data.set(d);
        this.loadAvailablePlans();
        if (this.isAdmin()) {
          this.loadSubscriptions();
        } else {
          this.loading.set(false);
        }
      },
      error: (e) => {
        this.error.set(e?.error?.error?.message || e?.message || 'Error al cargar los datos de la empresa');
        this.loading.set(false);
      },
    });
  }

  private loadAvailablePlans(): void {
    this.publicPlanSvc.getPlans().subscribe({
      next: (plans) => {
        this.availablePlans.set(plans);
        if (!this.isAdmin()) {
          this.loading.set(false);
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  protected loadSubscriptions(): void {
    this.orgSvc.getSubscriptions().subscribe({
      next: (subs) => {
        this.subscriptions.set(subs);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  // ── Manejo de Settings (Configuración de Tenant) ───────────────
  protected loadSettings(): void {
    this.loadingSettings.set(true);
    this.settingsError.set(null);
    this.tenantSvc.getSettings().subscribe({
      next: (s) => {
        this.tenantSettings.set(s);
        this.settingsForm.patchValue({
          legalName: s.legalName || s.name || '',
          tradeName: s.tradeName || '',
          nit: s.nit || '',
          manufacturingSector: s.manufacturingSector || '',
          currency: s.currency || 'USD',
          timezone: s.timezone || 'America/La_Paz',
          dateFormat: s.dateFormat || 'YYYY-MM-DD',
          address: s.address || '',
          latitude: s.latitude ?? null,
          longitude: s.longitude ?? null,
          mapsUrl: s.mapsUrl || '',
          logoUrl: s.logoUrl || '',
          bannerUrl: s.bannerUrl || '',
        });
        this.loadingSettings.set(false);
      },
      error: (err) => {
        this.settingsError.set(err?.error?.error?.message || 'Error al cargar la configuración de empresa');
        this.loadingSettings.set(false);
      }
    });
  }

  protected onMapLocationChange(coords: { latitude: number | null; longitude: number | null }): void {
    this.settingsForm.patchValue({
      latitude: coords.latitude,
      longitude: coords.longitude,
      mapsUrl: null,
    });
    this.settingsForm.markAsDirty();
  }

  protected saveSettings(): void {
    if (this.settingsForm.invalid) {
      this.settingsForm.markAllAsTouched();
      return;
    }

    this.savingSettings.set(true);
    this.settingsSuccess.set(null);
    this.settingsError.set(null);

    const formVal = this.settingsForm.getRawValue();
    const latRaw = formVal.latitude;
    const lonRaw = formVal.longitude;
    const parseCoord = (v: any): number | null => {
      if (v === null || v === undefined || v === '') return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };
    const req: TenantSettingsUpdateRequest = {
      legalName: formVal.legalName?.trim(),
      tradeName: formVal.tradeName?.trim() || null,
      nit: formVal.nit?.trim() || null,
      manufacturingSector: formVal.manufacturingSector?.trim() || null,
      currency: formVal.currency?.trim(),
      timezone: formVal.timezone?.trim(),
      dateFormat: formVal.dateFormat?.trim(),
      address: formVal.address?.trim() || null,
      latitude: parseCoord(latRaw),
      longitude: parseCoord(lonRaw),
      mapsUrl: formVal.mapsUrl?.trim() || null,
      logoUrl: formVal.logoUrl?.trim() || null,
      bannerUrl: formVal.bannerUrl?.trim() || null,
    };

    this.tenantSvc.updateSettings(req).subscribe({
      next: (updated) => {
        this.tenantSettings.set(updated);
        this.savingSettings.set(false);
        this.settingsSuccess.set('Configuración e identidad visual guardadas exitosamente.');
        setTimeout(() => this.settingsSuccess.set(null), 5000);
        this.authSvc.getMyOrganizations().subscribe();
        this.load();
      },
      error: (err) => {
        this.savingSettings.set(false);
        this.settingsError.set(err?.error?.error?.message || 'Error al guardar la configuración');
      }
    });
  }

  // ── Manejo de Unidades de Medida (UOM) ─────────────────────────
  protected loadUnitsOfMeasure(): void {
    this.loadingUom.set(true);
    this.uomError.set(null);
    this.tenantSvc.getUnitsOfMeasure().subscribe({
      next: (list) => {
        this.unitsOfMeasure.set(list);
        this.loadingUom.set(false);
      },
      error: (err) => {
        this.uomError.set(err?.error?.error?.message || 'Error al cargar el catálogo de unidades de medida');
        this.loadingUom.set(false);
      }
    });
  }

  protected openCreateUomModal(): void {
    this.editingUomId.set(null);
    this.uomForm.reset({
      code: '',
      name: '',
      symbol: '',
      description: '',
    });
    this.uomError.set(null);
    this.showUomModal.set(true);
  }

  protected openEditUomModal(uom: TenantUnitOfMeasure): void {
    this.editingUomId.set(uom.id);
    this.uomForm.setValue({
      code: uom.code,
      name: uom.name,
      symbol: uom.symbol || '',
      description: uom.description || '',
    });
    this.uomError.set(null);
    this.showUomModal.set(true);
  }

  protected closeUomModal(): void {
    this.showUomModal.set(false);
    this.editingUomId.set(null);
    this.uomForm.reset();
  }

  protected saveUom(): void {
    if (this.uomForm.invalid) {
      this.uomForm.markAllAsTouched();
      return;
    }

    this.savingUom.set(true);
    this.uomError.set(null);
    const val = this.uomForm.getRawValue();
    const req: TenantUnitOfMeasureRequest = {
      code: (val.code || '').trim().toUpperCase(),
      name: (val.name || '').trim(),
      symbol: (val.symbol || '').trim() || undefined,
      description: (val.description || '').trim() || undefined,
    };

    const editId = this.editingUomId();
    const call$ = editId
      ? this.tenantSvc.updateUnitOfMeasure(editId, req)
      : this.tenantSvc.createUnitOfMeasure(req);

    call$.subscribe({
      next: () => {
        this.savingUom.set(false);
        this.closeUomModal();
        this.uomSuccess.set(editId ? 'Unidad de medida actualizada.' : 'Unidad de medida registrada.');
        setTimeout(() => this.uomSuccess.set(null), 4000);
        this.loadUnitsOfMeasure();
      },
      error: (err) => {
        this.savingUom.set(false);
        this.uomError.set(err?.error?.error?.message || 'Error al guardar unidad de medida');
      }
    });
  }

  protected toggleUomStatus(uom: TenantUnitOfMeasure): void {
    const action = uom.active ? 'desactivar' : 'activar';
    if (!confirm(`¿Desea ${action} la unidad de medida "${uom.name}" (${uom.code})?`)) {
      return;
    }

    this.tenantSvc.toggleUnitOfMeasureStatus(uom.id).subscribe({
      next: () => {
        this.uomSuccess.set(`Unidad de medida "${uom.name}" actualizada.`);
        setTimeout(() => this.uomSuccess.set(null), 4000);
        this.loadUnitsOfMeasure();
      },
      error: (err) => {
        alert(err?.error?.error?.message || 'Error al cambiar estado de unidad de medida');
      }
    });
  }

  // ── Manejo de Cambio / Renovación de Plan (4 Pasos) ───────────
  protected initiatePlanChange(plan: PublicPlan): void {
    this.selectedPlan.set(plan);

    // Default price option: pick monthly or first available
    if (plan.priceOptions && plan.priceOptions.length > 0) {
      const monthly = plan.priceOptions.find(p => p.periodUnit === 'MONTHS' && p.periodQuantity === 1);
      this.selectedPriceOption.set(monthly || plan.priceOptions[0]);
    } else {
      this.selectedPriceOption.set({
        id: 0,
        periodUnit: 'MONTHS',
        periodQuantity: 1,
        price: 0,
        currency: 'USD',
      });
    }

    this.showConfirmModal.set(true);
  }

  protected selectOption(opt: PublicPlanPriceOption): void {
    this.selectedPriceOption.set(opt);
  }

  protected confirmPlanChange(): void {
    const target = this.selectedPlan();
    if (!target) return;

    const opt = this.selectedPriceOption();
    const unit = opt?.periodUnit || 'MONTHS';
    const qty = opt?.periodQuantity || 1;
    const priceOptionId = opt?.id && opt.id > 0 ? opt.id : undefined;

    this.actionLoading.set(true);
    this.error.set(null);

    this.orgSvc.changePlan(target.code, unit, qty, priceOptionId).subscribe({
      next: (res) => {
        this.actionLoading.set(false);
        this.showConfirmModal.set(false);
        this.selectedPlan.set(null);
        this.selectedPriceOption.set(null);
        this.successMessage.set(res.message);
        this.showSuccessModal.set(true);
        this.load();
        this.entitlementSvc.refreshEntitlements();
        this.authSvc.getMyOrganizations().subscribe({ error: () => {} });
      },
      error: (err) => {
        this.actionLoading.set(false);
        this.showConfirmModal.set(false);
        const errorObj = err?.error?.error;
        this.error.set(errorObj?.message || 'Error al procesar el cambio de plan');
      }
    });
  }

  protected closeConfirmModal(): void {
    if (this.actionLoading()) return;
    this.showConfirmModal.set(false);
    this.selectedPlan.set(null);
    this.selectedPriceOption.set(null);
  }

  protected closeDowngradeModal(): void {
    this.showDowngradeModal.set(false);
    this.selectedPlan.set(null);
    this.downgradeViolations.set([]);
  }

  protected closeSuccessModal(): void {
    this.showSuccessModal.set(false);
    this.load();
  }

  protected dismissSuccess(): void {
    this.successMessage.set(null);
  }

  // ── Helpers de Evaluación de Plan y Etiquetas ──────────────────
  protected isCurrentPlan(planCode: string): boolean {
    return this.data()?.plan.code?.toUpperCase() === planCode.toUpperCase();
  }

  protected isPaidPlanWithoutPrices(plan: PublicPlan): boolean {
    return plan.code !== 'FREE' && (!plan.priceOptions || plan.priceOptions.length === 0);
  }

  protected getPlanCommercialName(code?: string): string {
    if (!code) return 'Plan';
    const c = code.toUpperCase();
    if (c === 'FREE') return 'Plan Gratuito';
    if (c === 'BASIC') return 'Plan Básico';
    if (c === 'PROFESSIONAL') return 'Plan Profesional';
    if (c === 'MAX' || c === 'ENTERPRISE') return 'Plan Empresarial';
    return code;
  }

  protected getComplianceBadgeClass(status?: string): string {
    if (status === 'COMPLIANT') {
      return 'bg-emerald-50 text-emerald-800 border-emerald-300';
    }
    return 'bg-amber-50 text-amber-900 border-amber-300 animate-pulse';
  }

  protected getComplianceLabel(status?: string): string {
    if (status === 'COMPLIANT') {
      return 'Cumplimiento Correcto';
    }
    return 'Restringido por Límites de Plan';
  }

  protected calculateEstimatedEndsAt(unit?: string, qty?: number): Date {
    const d = new Date();
    const q = qty || 1;
    if (unit === 'DAYS') {
      d.setDate(d.getDate() + q);
    } else if (unit === 'YEARS') {
      d.setFullYear(d.getFullYear() + q);
    } else {
      d.setMonth(d.getMonth() + q);
    }
    return d;
  }

  protected formatPeriodOptionLabel(opt: PublicPlanPriceOption): string {
    const qty = opt.periodQuantity;
    let unitLabel = '';
    if (opt.periodUnit === 'DAYS') unitLabel = qty === 1 ? 'día' : 'días';
    else if (opt.periodUnit === 'MONTHS') unitLabel = qty === 1 ? 'mes' : 'meses';
    else if (opt.periodUnit === 'YEARS') unitLabel = qty === 1 ? 'año' : 'años';
    return `${qty} ${unitLabel} — $${opt.price} ${opt.currency}`;
  }

  protected getExceededWarnings(target?: PublicPlan | null): string[] {
    if (!target || !this.data()) return [];
    const u = this.data()!.usage;
    const warnings: string[] = [];

    if (u.branches.used > target.maxBranches) {
      warnings.push(`Sucursales activas: ${u.branches.used} (Límite nuevo: ${target.maxBranches}, exceso de ${u.branches.used - target.maxBranches})`);
    }
    if (u.warehouses.used > target.maxWarehouses) {
      warnings.push(`Almacenes activos: ${u.warehouses.used} (Límite nuevo: ${target.maxWarehouses}, exceso de ${u.warehouses.used - target.maxWarehouses})`);
    }
    if (!target.unlimitedProducts && target.maxProducts !== null && u.products.used > target.maxProducts) {
      warnings.push(`Artículos activos: ${u.products.used} (Límite nuevo: ${target.maxProducts}, exceso de ${u.products.used - target.maxProducts})`);
    }
    if (u.suppliers && !target.unlimitedSuppliers && target.maxSuppliers != null && u.suppliers.used > target.maxSuppliers) {
      warnings.push(`Proveedores activos: ${u.suppliers.used} (Límite nuevo: ${target.maxSuppliers}, exceso de ${u.suppliers.used - target.maxSuppliers})`);
    }
    if (u.users && !target.unlimitedUsers && target.maxInternalUsers != null && u.users.used > target.maxInternalUsers) {
      warnings.push(`Usuarios internos: ${u.users.used} (Límite nuevo: ${target.maxInternalUsers}, exceso de ${u.users.used - target.maxInternalUsers})`);
    }

    return warnings;
  }

  // ── Helpers de Consumo y Tarjetas ──────────────────────────────
  protected cards(): UsageCard[] {
    const d = this.data();
    if (!d) return [];
    const list: UsageCard[] = [
      { key: 'branches', label: 'Sucursales', hint: 'Sedes y puntos operativos registrados', usage: d.usage.branches },
      { key: 'warehouses', label: 'Almacenes', hint: 'Almacenes físicos y depósitos registrados', usage: d.usage.warehouses },
      { key: 'products', label: 'Artículos activos', hint: 'Catálogo activo de materias primas y productos', usage: d.usage.products },
    ];
    if (d.usage.suppliers) {
      list.push({
        key: 'suppliers',
        label: 'Proveedores activos',
        hint: 'Proveedores habilitados para compras y suministros',
        usage: d.usage.suppliers,
      });
    }
    if (d.usage.users) {
      list.push({
        key: 'users',
        label: 'Usuarios internos',
        hint: 'Cuentas activas operativas del equipo de trabajo',
        usage: d.usage.users,
      });
    }
    return list;
  }

  protected percent(u: ResourceUsage): number {
    if (u.unlimited || !u.limit) return 0;
    return Math.min(100, Math.round((u.used / u.limit) * 100));
  }

  protected barClass(u: ResourceUsage): string {
    const p = this.percent(u);
    if (p >= 100) return 'from-rose-500 to-red-600';
    if (p >= 80) return 'from-amber-400 to-orange-500';
    return 'from-sky-500 to-indigo-600';
  }

  protected usageText(u: ResourceUsage): string {
    return u.unlimited ? `${u.used} · Ilimitado` : `${u.used} / ${u.limit}`;
  }

  // ── Helpers de Historial ───────────────────────────────────────
  protected getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'ACTIVE':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold';
      case 'UPGRADED':
        return 'bg-sky-50 text-sky-800 border-sky-300';
      case 'DOWNGRADED':
        return 'bg-amber-50 text-amber-800 border-amber-300';
      case 'SUSPENDED':
        return 'bg-amber-50 text-amber-800 border-amber-300';
      case 'EXPIRED':
      case 'CANCELLED':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  }

  protected getStatusLabel(status: string): string {
    switch (status) {
      case 'ACTIVE': return 'Vigente';
      case 'UPGRADED': return 'Mejorado (Upgrade)';
      case 'DOWNGRADED': return 'Reducido (Downgrade)';
      case 'SUSPENDED': return 'Suspendido';
      case 'EXPIRED': return 'Expirado';
      case 'CANCELLED': return 'Cancelada';
      default: return status;
    }
  }

  protected formatPeriodString(unit?: string, qty?: number): string {
    if (!unit || !qty) return '-';
    let u = unit.toLowerCase();
    if (unit === 'DAYS') u = qty === 1 ? 'día' : 'días';
    if (unit === 'MONTHS') u = qty === 1 ? 'mes' : 'meses';
    if (unit === 'YEARS') u = qty === 1 ? 'año' : 'años';
    return `${qty} ${u}`;
  }

  protected formatSubscriptionDuration(sub: SubscriptionHistory): string {
    if (sub.planCode === 'FREE') {
      return 'Sin vencimiento';
    }
    if (sub.billingPeriodUnit && sub.billingPeriodQuantity) {
      const qty = sub.billingPeriodQuantity;
      let u = sub.billingPeriodUnit.toLowerCase();
      if (sub.billingPeriodUnit === 'DAYS') u = qty === 1 ? 'día' : 'días';
      if (sub.billingPeriodUnit === 'MONTHS') u = qty === 1 ? 'mes' : 'meses';
      if (sub.billingPeriodUnit === 'YEARS') u = qty === 1 ? 'año' : 'años';
      return `${qty} ${u}`;
    }
    return 'No registrado históricamente';
  }

  protected formatSubscriptionPrice(sub: SubscriptionHistory): string {
    if (sub.planCode === 'FREE') {
      return 'Gratuito';
    }
    if (sub.priceAtPurchase !== undefined && sub.priceAtPurchase !== null) {
      if (Number(sub.priceAtPurchase) === 0) {
        return 'Gratuito';
      }
      return `${sub.currency || 'USD'} ${sub.priceAtPurchase}`;
    }
    return 'No registrado históricamente';
  }

  protected formatSubscriptionEndsAt(sub: SubscriptionHistory): string {
    if (sub.planCode === 'FREE') {
      return 'Sin vencimiento';
    }
    if (sub.endsAt) {
      const d = new Date(sub.endsAt);
      return d.toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric' });
    }
    return 'No registrado históricamente';
  }
}
