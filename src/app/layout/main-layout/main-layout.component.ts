import { Component, ElementRef, HostListener, inject, OnInit, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { AuthService } from '../../auth/auth.service';
import { ProfileModalComponent } from '../../features/users/profile-modal/profile-modal.component';
import { ToastComponent } from '../../shared/toast/toast.component';
import { ErrorModalComponent } from '../../shared/error-modal/error-modal.component';
import { ConfirmModalComponent } from '../../shared/confirm/confirm-modal.component';
import { PlanEntitlementService } from '../../core/services/plan-entitlement.service';
import { ToastService } from '../../shared/toast/toast.service';
import { StoreMembershipItemDTO } from '../../models/auth.models';
import { DEFAULT_AVATARS, DEFAULT_BANNERS, BUSINESS_CATEGORIES, getRandomDefaultAvatar, getRandomDefaultBanner } from '../../core/utils/store-presets';
import { BusinessImageService } from '../../core/services/business-image.service';
import { ImageCropperModalComponent } from '../../shared/image-cropper/image-cropper-modal.component';
import { resolveMediaUrl } from '../../core/utils/media.utils';
import { ThemeService } from '../../core/services/theme.service';
import { GuidedTourService } from '../../shared/onboarding/guided-tour.service';
import { GuidedTourComponent } from '../../shared/onboarding/guided-tour.component';

interface NavItem {
  label: string;
  route: string;
  icon: SafeHtml;
  tourId?: string;
  module?: string;
  adminOnly?: boolean;
  roles?: string[];
  requiredFeature?: string;
}

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule, ProfileModalComponent, ToastComponent, ErrorModalComponent, ConfirmModalComponent, ImageCropperModalComponent, GuidedTourComponent],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.css',
})
export class MainLayoutComponent implements OnInit {
  protected readonly resolveMediaUrl = resolveMediaUrl;

  protected readonly showModalCropper = signal(false);
  protected readonly modalCropperImageSrc = signal<string | null>(null);
  protected readonly modalCropperType = signal<'LOGO' | 'BANNER'>('LOGO');
  protected readonly modalCropperTitle = signal<string>('');
  protected readonly auth = inject(AuthService);
  protected readonly entitlements = inject(PlanEntitlementService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly businessImageService = inject(BusinessImageService);
  private readonly elRef = inject(ElementRef<HTMLElement>);
  protected readonly themeService = inject(ThemeService);
  protected readonly tour = inject(GuidedTourService);

  ngOnInit(): void {
    const user = this.auth.currentUser();
    const store = this.auth.currentStore();
    this.themeService
      .loadPreferences(user?.userId, store?.organizationId, store?.organizationCode || store?.organizationName)
      .subscribe(() => {
        this.tour.maybeStartFirstTime();
      });
  }

  protected readonly uploadingStoreLogo = signal(false);
  protected readonly uploadingStoreBanner = signal(false);

  protected readonly sidebarOpen = signal(typeof window !== 'undefined' ? window.innerWidth >= 1024 : true);
  protected readonly profileModalOpen = signal(false);
  protected readonly storeDropdownOpen = signal(false);
  protected readonly userDropdownOpen = signal(false);

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (!target.closest('[data-dropdown-root="store"]')) {
      this.storeDropdownOpen.set(false);
    }
    if (!target.closest('[data-dropdown-root="user"]')) {
      this.userDropdownOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.storeDropdownOpen.set(false);
    this.userDropdownOpen.set(false);
  }

  protected startGuidedTour(): void {
    this.storeDropdownOpen.set(false);
    this.userDropdownOpen.set(false);
    this.tour.start();
  }

  protected closeSidebarOnMobile(): void {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      this.sidebarOpen.set(false);
    }
  }

  protected toggleUserDropdown(): void {
    this.userDropdownOpen.update(v => !v);
    if (this.userDropdownOpen()) {
      this.storeDropdownOpen.set(false);
    }
  }
  protected readonly newStoreModalOpen = signal(false);
  protected readonly registeringStore = signal(false);
  protected readonly switchingStore = signal(false);
  protected readonly switchingStoreName = signal('');

  readonly defaultAvatars = DEFAULT_AVATARS;
  readonly defaultBanners = DEFAULT_BANNERS;
  readonly categories = BUSINESS_CATEGORIES;

  newStoreData = {
    name: '',
    code: '',
    rubro: BUSINESS_CATEGORIES[0],
    customRubro: '',
    nit: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    shortDescription: '',
    logoUrl: DEFAULT_AVATARS[0].url,
    bannerUrl: DEFAULT_BANNERS[0].url,
    planCode: 'FREE'
  };

  protected openProfileModal(): void {
    this.profileModalOpen.set(true);
  }

  protected closeProfileModal(): void {
    this.profileModalOpen.set(false);
  }

  protected toggleStoreDropdown(): void {
    this.storeDropdownOpen.update(v => !v);
    if (this.storeDropdownOpen()) {
      this.userDropdownOpen.set(false);
    }
  }

  protected switchStore(st: StoreMembershipItemDTO): void {
    this.storeDropdownOpen.set(false);
    if (st.organizationId === this.auth.currentStore()?.organizationId) {
      return;
    }

    this.switchingStore.set(true);
    this.switchingStoreName.set(st.organizationName);

    this.auth.switchOrganization({ organizationId: st.organizationId }).subscribe({
      next: () => {
        this.switchingStore.set(false);
        this.toast.success(`Conectado a ${st.organizationName}`);
        this.entitlements.refreshEntitlements();

        const currentUrl = this.router.url;
        if (currentUrl.startsWith('/profile') || currentUrl.startsWith('/mi-perfil')) {
          // Permanecer en perfil sin salto destructivo
          return;
        }

        // Navegar al tablero ejecutivo de la tienda seleccionada
        this.router.navigate(['/dashboard']);
      },
      error: (err: any) => {
        this.switchingStore.set(false);
        this.toast.error(err.error?.error?.message || err.error?.message || 'Error al cambiar de tienda');
      }
    });
  }

  protected openNewStoreModal(): void {
    this.storeDropdownOpen.set(false);
    this.newStoreData = {
      name: '',
      code: '',
      rubro: BUSINESS_CATEGORIES[0],
      customRubro: '',
      nit: '',
      contactEmail: '',
      contactPhone: '',
      address: '',
      shortDescription: '',
      logoUrl: getRandomDefaultAvatar(),
      bannerUrl: getRandomDefaultBanner(),
      planCode: 'FREE'
    };
    this.newStoreModalOpen.set(true);
  }

  protected closeNewStoreModal(): void {
    this.newStoreModalOpen.set(false);
  }

  protected onNewStoreNameChange(): void {
    if (this.newStoreData.name) {
      this.newStoreData.code = this.newStoreData.name
        .toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .substring(0, 45);
    }
  }

  protected onNewStoreLogoSelected(event: any): void {
    const file = event.target.files?.[0];
    if (file) {
      this.modalCropperImageSrc.set(URL.createObjectURL(file));
      this.modalCropperType.set('LOGO');
      this.modalCropperTitle.set('Ajustar y Recortar Logotipo de la Tienda (1:1)');
      this.showModalCropper.set(true);
      event.target.value = '';
    }
  }

  protected onNewStoreBannerSelected(event: any): void {
    const file = event.target.files?.[0];
    if (file) {
      this.modalCropperImageSrc.set(URL.createObjectURL(file));
      this.modalCropperType.set('BANNER');
      this.modalCropperTitle.set('Ajustar y Recortar Portada de la Tienda (16:5)');
      this.showModalCropper.set(true);
      event.target.value = '';
    }
  }

  protected onModalImageCropped(croppedFile: File): void {
    this.showModalCropper.set(false);
    this.modalCropperImageSrc.set(null);

    const type = this.modalCropperType();
    if (type === 'LOGO') {
      this.uploadingStoreLogo.set(true);
      this.businessImageService.uploadImage(croppedFile, 'LOGO').subscribe({
        next: (url) => {
          this.uploadingStoreLogo.set(false);
          this.newStoreData.logoUrl = url;
          this.toast.success('Logotipo procesado y listo');
        },
        error: (err) => {
          this.uploadingStoreLogo.set(false);
          this.toast.error(err.message || 'Error al subir logotipo');
        }
      });
    } else {
      this.uploadingStoreBanner.set(true);
      this.businessImageService.uploadImage(croppedFile, 'BANNER').subscribe({
        next: (url) => {
          this.uploadingStoreBanner.set(false);
          this.newStoreData.bannerUrl = url;
          this.toast.success('Portada procesada y lista');
        },
        error: (err) => {
          this.uploadingStoreBanner.set(false);
          this.toast.error(err.message || 'Error al subir banner de portada');
        }
      });
    }
  }

  protected onModalCropCancelled(): void {
    this.showModalCropper.set(false);
    this.modalCropperImageSrc.set(null);
  }

  protected submitNewStore(): void {
    if (!this.newStoreData.name.trim()) return;
    if (this.uploadingStoreLogo() || this.uploadingStoreBanner()) {
      this.toast.warning('Espera a que finalice la subida de imágenes');
      return;
    }
    this.registeringStore.set(true);

    const resolvedRubro = this.newStoreData.rubro === 'Otro'
      ? (this.newStoreData.customRubro?.trim() || 'Otro')
      : (this.newStoreData.rubro?.trim() || undefined);

    this.auth.registerOrganization({
      companyName: this.newStoreData.name.trim(),
      name: this.newStoreData.name.trim(),
      code: this.newStoreData.code?.trim() || undefined,
      rubro: resolvedRubro,
      nit: this.newStoreData.nit?.trim() || undefined,
      contactEmail: this.newStoreData.contactEmail?.trim() || undefined,
      contactPhone: this.newStoreData.contactPhone?.trim() || undefined,
      address: this.newStoreData.address?.trim() || undefined,
      shortDescription: this.newStoreData.shortDescription?.trim() || undefined,
      logoUrl: this.newStoreData.logoUrl || getRandomDefaultAvatar(),
      bannerUrl: this.newStoreData.bannerUrl || getRandomDefaultBanner(),
      planCode: this.newStoreData.planCode || 'FREE'
    }).subscribe({
      next: (newStore) => {
        this.registeringStore.set(false);
        this.toast.success(`Tienda "${newStore.organizationName}" creada exitosamente`);
        this.closeNewStoreModal();
        this.auth.getMyOrganizations().subscribe({
          next: () => {
            this.switchStore(newStore);
          }
        });
      },
      error: (err: any) => {
        this.registeringStore.set(false);
        this.toast.error(err.error?.error?.message || err.error?.message || 'Error al crear la tienda');
      }
    });
  }

  protected isFeatureLocked(item: NavItem): boolean {
    if (!item.requiredFeature) return false;
    return !this.entitlements.hasFeature(item.requiredFeature);
  }

  protected isItemVisible(item: NavItem): boolean {
    if (this.auth.isSuperAdmin()) {
      return false;
    }
    if (item.adminOnly && !this.auth.isAdmin()) {
      return false;
    }
    if (item.module) {
      return this.auth.canRead(item.module);
    }
    if (item.roles && !this.auth.hasAnyRole(item.roles) && !this.auth.isAdmin()) {
      return false;
    }
    return true;
  }

  protected readonly navItems: NavItem[] = [
    {
      label: 'Inicio',
      route: '/dashboard',
      tourId: 'nav-dashboard',
      roles: ['ROLE_ADMIN', 'ROLE_PLANNER', 'ROLE_PURCHASER', 'ROLE_WAREHOUSE'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"/>
             </svg>`),
    },
    {
      label: 'Artículos',
      route: '/items',
      tourId: 'nav-items',
      module: 'ITEMS',
      roles: ['ROLE_ADMIN', 'ROLE_PLANNER', 'ROLE_PURCHASER', 'ROLE_WAREHOUSE'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"/>
             </svg>`),
    },
    {
      label: 'Proveedores',
      route: '/suppliers',
      module: 'SUPPLIERS',
      roles: ['ROLE_ADMIN', 'ROLE_PLANNER', 'ROLE_PURCHASER'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"/>
             </svg>`),
    },
    {
      label: 'Lista de Materiales',
      route: '/bom',
      module: 'BOM',
      roles: ['ROLE_ADMIN', 'ROLE_PLANNER'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V19.5a2.25 2.25 0 002.25 2.25h.75m0-3H12m0 0v-2.625M12 18.75v.375"/>
             </svg>`),
    },
    {
      label: 'Plan de Producción',
      route: '/mps',
      module: 'MPS',
      roles: ['ROLE_ADMIN', 'ROLE_PLANNER', 'ROLE_PURCHASER'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9-6h.008v.008H12V10.5zm0 2.25h.008v.008H12V12.75zm0 2.25h.008v.008H12V15zm0 2.25h.008v.008H12V17.25zm2.25-4.5h.008v.008H14.25V10.5zm0 2.25h.008v.008H14.25V12.75zm0 2.25h.008v.008H14.25V15zm0 2.25h.008v.008H14.25V17.25z"/>
             </svg>`),
    },
    {
      label: 'Inventario',
      route: '/inventory',
      tourId: 'nav-inventory',
      module: 'INVENTORY',
      roles: ['ROLE_ADMIN', 'ROLE_WAREHOUSE', 'ROLE_PLANNER', 'ROLE_PURCHASER'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"/>
             </svg>`),
    },
    {
      label: 'Plan MRP',
      route: '/mrp',
      tourId: 'nav-mrp',
      module: 'MRP',
      roles: ['ROLE_ADMIN', 'ROLE_PLANNER', 'ROLE_PURCHASER'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605"/>
             </svg>`),
    },
    {
      label: 'Pedidos de Clientes',
      route: '/customer-orders',
      module: 'CUSTOMER_ORDERS',
      roles: ['ROLE_ADMIN', 'ROLE_PLANNER'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25c-.669 0-1.188-.578-1.119-1.243l1.263-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119.993zM8.25 10.5a3.75 3.75 0 117.5 0"/>
             </svg>`),
    },
    {
      label: 'Órdenes de Compra',
      route: '/purchase-orders',
      tourId: 'nav-purchase-orders',
      module: 'PURCHASE_ORDERS',
      roles: ['ROLE_ADMIN', 'ROLE_PURCHASER', 'ROLE_PLANNER', 'ROLE_WAREHOUSE'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"/>
             </svg>`),
    },
    {
      label: 'Órdenes de Fabricación',
      route: '/work-orders',
      module: 'WORK_ORDERS',
      roles: ['ROLE_ADMIN', 'ROLE_PLANNER', 'ROLE_WAREHOUSE'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085m-1.745 1.437L5.909 7.5H4.5L2.25 3.75l1.5-1.5L7.5 4.5v1.409l4.26 4.26m-1.745 1.437l1.745-1.437m6.615 8.206L15.75 15.75M4.867 19.125h.008v.008h-.008v-.008z"/>
             </svg>`),
    },
    {
      label: 'Lotes de Inventario',
      route: '/batches',
      module: 'BATCHES',
      roles: ['ROLE_ADMIN', 'ROLE_WAREHOUSE', 'ROLE_PLANNER', 'ROLE_PURCHASER'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9"/>
             </svg>`),
    },
    {
      label: 'Reportes',
      route: '/reports',
      tourId: 'nav-reports',
      module: 'REPORTS',
      requiredFeature: 'REPORTS',
      roles: ['ROLE_ADMIN', 'ROLE_PLANNER', 'ROLE_PURCHASER', 'ROLE_WAREHOUSE'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/>
             </svg>`),
    },
    {
      label: 'Analítica y BI',
      route: '/analytics',
      tourId: 'nav-analytics',
      module: 'REPORTS',
      requiredFeature: 'REPORTS',
      roles: ['ROLE_ADMIN', 'ROLE_PLANNER', 'ROLE_PURCHASER', 'ROLE_WAREHOUSE'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"/>
             </svg>`),
    },
    {
      label: 'Sucursales y Almacenes',
      route: '/branches',
      module: 'BRANCHES',
      roles: ['ROLE_ADMIN', 'ROLE_WAREHOUSE', 'ROLE_PLANNER', 'ROLE_PURCHASER'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
             </svg>`),
    },
    {
      label: 'Usuarios',
      route: '/users',
      module: 'USERS',
      adminOnly: true,
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"/>
             </svg>`),
    },
    {
      label: 'Roles y Permisos',
      route: '/roles',
      module: 'USERS',
      adminOnly: true,
      requiredFeature: 'CUSTOM_ROLES',
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
             </svg>`),
    },
    {
      label: 'Mi Organización',
      route: '/organization',
      module: 'ORGANIZATION',
      adminOnly: true,
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
             </svg>`),
    },
    {
      label: 'Bitácora de Auditoría',
      route: '/audit-logs',
      module: 'AUDIT_LOGS',
      adminOnly: true,
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
             </svg>`),
    },
    {
      label: 'Respaldos',
      route: '/backups',
      adminOnly: true,
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
             </svg>`),
    },
    {
      label: 'Apariencia',
      route: '/settings/appearance',
      roles: ['ROLE_ADMIN', 'ROLE_PLANNER', 'ROLE_PURCHASER', 'ROLE_WAREHOUSE'],
      icon: this.sanitizer.bypassSecurityTrustHtml(`<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" d="M4.098 19.902a3.75 3.75 0 005.304 0l6.401-6.402M6.75 21A3.75 3.75 0 013 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 003.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.438-.439 1.15-.439 1.59 0l3.712 3.713c.44.44.44 1.152 0 1.59l-2.879 2.88M6.75 17.25h.008v.008H6.75v-.008z" />
             </svg>`),
    },
  ];

  protected toggleSidebar(): void {
    this.sidebarOpen.update(v => !v);
  }
}
