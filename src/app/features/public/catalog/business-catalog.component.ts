import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { PublicBusinessService } from '../../../core/services/public-business.service';
import { ClientOrderService } from '../../../core/services/client-order.service';
import { AuthService } from '../../../auth/auth.service';
import { BusinessPublic, PublicProduct } from '../../../models/public.models';
import { formatItemCurrency } from '../../../models/item.models';
import { resolveMediaUrl } from '../../../core/utils/media.utils';
import { StoreLocationMapComponent } from '../../../shared/store-location-map/store-location-map.component';

@Component({
  selector: 'app-business-catalog',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, StoreLocationMapComponent],
  templateUrl: './business-catalog.component.html',
})
export class BusinessCatalogComponent implements OnInit {
  readonly resolveMediaUrl = resolveMediaUrl;
  readonly formatCurrency = formatItemCurrency;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly businessService = inject(PublicBusinessService);
  private readonly clientOrderService = inject(ClientOrderService);
  protected readonly auth = inject(AuthService);

  protected readonly organizationCode = signal<string>('');
  protected readonly business = signal<BusinessPublic | null>(null);
  protected readonly products = signal<PublicProduct[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly searchQuery = signal('');
  protected readonly selectedProduct = signal<PublicProduct | null>(null);

  protected readonly currentPage = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly totalElements = signal(0);
  protected readonly pageSize = 12;

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('organizationCode') || '';
    this.organizationCode.set(code);
    this.loadAll();
  }

  protected loadAll(): void {
    this.loading.set(true);
    this.error.set(null);
    const code = this.organizationCode();

    forkJoin({
      biz: this.businessService.getBusinessByCode(code),
      cat: this.businessService.getBusinessCatalog(code, this.searchQuery().trim(), this.currentPage(), this.pageSize),
    }).subscribe({
      next: ({ biz, cat }) => {
        this.business.set(biz);
        this.products.set(cat.content || []);
        this.currentPage.set(cat.number ?? cat.pageNumber ?? 0);
        this.totalPages.set(cat.totalPages || 0);
        this.totalElements.set(cat.totalElements || 0);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(this.extractError(err));
      },
    });
  }

  protected onSearch(): void {
    this.currentPage.set(0);
    const code = this.organizationCode();
    this.businessService.getBusinessCatalog(code, this.searchQuery().trim(), 0, this.pageSize).subscribe({
      next: (cat) => {
        this.products.set(cat.content || []);
        this.currentPage.set(cat.number ?? cat.pageNumber ?? 0);
        this.totalPages.set(cat.totalPages || 0);
        this.totalElements.set(cat.totalElements || 0);
      },
    });
  }

  protected openProductDetail(p: PublicProduct): void {
    this.selectedProduct.set(p);
  }

  protected closeProductDetail(): void {
    this.selectedProduct.set(null);
  }

  protected onPageChange(page: number): void {
    if (page >= 0 && page < this.totalPages()) {
      this.currentPage.set(page);
      const code = this.organizationCode();
      this.businessService.getBusinessCatalog(code, this.searchQuery().trim(), page, this.pageSize).subscribe({
        next: (cat) => {
          this.products.set(cat.content || []);
          this.currentPage.set(cat.number ?? cat.pageNumber ?? 0);
          this.totalPages.set(cat.totalPages || 0);
          window.scrollTo({ top: 320, behavior: 'smooth' });
        },
      });
    }
  }

  protected availabilityBadgeClass(status?: string): string {
    switch (status) {
      case 'IN_STOCK':
        return 'bg-emerald-600 text-white';
      case 'LOW_STOCK':
        return 'bg-amber-500 text-white';
      case 'BACKORDER':
        return 'bg-indigo-600 text-white';
      case 'OUT_OF_STOCK':
        return 'bg-rose-600 text-white';
      default:
        return 'bg-slate-600 text-white';
    }
  }

  protected availabilityText(p: PublicProduct): string {
    if (p.availabilityLabel) return p.availabilityLabel;
    if (p.availabilityStatus === 'LOW_STOCK') return 'Pocas Unidades';
    if (p.availabilityStatus === 'BACKORDER') return 'Sin stock · Por encargo';
    if (p.availabilityStatus === 'OUT_OF_STOCK') return 'Sin unidades';
    return p.availableForOrder ? 'En Stock' : 'Sin unidades';
  }

  protected orderProduct(p: PublicProduct): void {
    if (!p.availableForOrder) return;

    const pendingItem = {
      organizationCode: this.organizationCode(),
      itemId: p.id,
      itemCode: p.code,
      itemName: p.name,
      quantity: 1,
      salePrice: p.salePrice ?? null,
      saleCurrency: p.saleCurrency || 'BOB',
      imageUrl: p.imageUrl ?? null,
      availabilityStatus: p.availabilityStatus,
      allowBackorder: p.allowBackorder,
    };

    const isClient = this.auth.isLoggedIn() && this.auth.currentUser()?.roles?.includes('ROLE_CLIENT');
    if (isClient) {
      this.clientOrderService.addItem({
        itemId: p.id,
        code: p.code,
        name: p.name,
        quantity: 1,
        salePrice: p.salePrice ?? 0,
        saleCurrency: p.saleCurrency || 'BOB',
        organizationCode: this.organizationCode(),
        imageUrl: p.imageUrl ?? null,
        availabilityStatus: p.availabilityStatus,
        allowBackorder: p.allowBackorder,
      });
      this.router.navigate(['/cliente/carrito']);
      return;
    }

    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem('mrp_pending_order_item', JSON.stringify(pendingItem));
    }
    this.router.navigate(['/login'], {
      queryParams: {
        returnUrl: '/cliente/carrito',
        org: this.organizationCode(),
        roleHint: 'client',
      },
    });
  }

  protected hasManualLocation(biz: BusinessPublic): boolean {
    return biz.latitude != null && biz.longitude != null &&
      Number.isFinite(Number(biz.latitude)) && Number.isFinite(Number(biz.longitude));
  }

  private extractError(err: any): string {
    if (!err) return 'No se pudo cargar la información del negocio.';
    const apiError = err.error?.error;
    if (apiError?.message) return apiError.message;
    if (err.error?.message) return err.error.message;
    return err.message || 'Error al comunicarse con el servidor.';
  }
}
