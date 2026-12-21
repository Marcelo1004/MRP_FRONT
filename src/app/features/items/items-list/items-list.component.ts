import { Component, inject, signal, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { ItemService } from '../../../core/services/item.service';
import { SupplierService } from '../../../core/services/supplier.service';
import { OrganizationService } from '../../../core/services/organization.service';
import { AuthService } from '../../../auth/auth.service';
import {
  Item,
  CreateItemRequest,
  UpdateItemRequest,
  ItemType,
  ItemUom,
  CurrencyOption,
  SUPPORTED_CURRENCIES,
  ITEM_TYPE_LABELS,
  ITEM_UOM_LABELS,
  formatItemCurrency,
} from '../../../models/item.models';
import { Supplier } from '../../../models/supplier.models';
import { ResourceUsage } from '../../../models/organization.models';
import { PageResponse } from '../../../models/api.models';
import { resolveMediaUrl } from '../../../core/utils/media.utils';

@Component({
  selector: 'app-items-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './items-list.component.html',
})
export class ItemsListComponent implements OnInit {
  protected readonly resolveMediaUrl = resolveMediaUrl;
  private readonly fb = inject(FormBuilder);
  private readonly itemSvc = inject(ItemService);
  private readonly supplierSvc = inject(SupplierService);
  private readonly orgSvc = inject(OrganizationService);
  protected readonly auth = inject(AuthService);

  // Table State
  protected readonly page = signal<PageResponse<Item> | null>(null);
  protected readonly productUsage = signal<ResourceUsage | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly notification = signal<string | null>(null);
  protected readonly typeLabels = ITEM_TYPE_LABELS;
  protected readonly uomLabels = ITEM_UOM_LABELS;

  // Filters State
  protected readonly searchQuery = signal('');
  protected readonly filterType = signal<ItemType | ''>('');
  protected readonly filterStatus = signal<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  protected readonly filterSupplier = signal<number | null>(null);
  protected readonly filterUom = signal<string>('');

  // Suppliers for dropdown
  protected readonly suppliers = signal<Supplier[]>([]);

  // Create / Edit Modal State
  protected readonly isModalOpen = signal(false);
  protected readonly isEditing = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);

  // Quick Detail Modal State
  protected readonly isDetailOpen = signal(false);
  protected readonly detailItem = signal<Item | null>(null);
  protected readonly loadingDetail = signal(false);
  protected readonly detailError = signal<string | null>(null);

  // Image Upload State
  protected readonly selectedImageFile = signal<File | null>(null);
  protected readonly imagePreviewUrl = signal<string | null>(null);
  protected readonly uploadingImage = signal(false);

  protected readonly itemTypes: ItemType[] = ['RAW_MATERIAL', 'WORK_IN_PROGRESS', 'FINISHED_GOOD'];
  protected readonly uomOptions: ItemUom[] = ['KG', 'G', 'L', 'ML', 'M', 'CM', 'UNIT'];
  protected readonly currencyOptions: CurrencyOption[] = SUPPORTED_CURRENCIES;
  protected readonly formatCurrency = formatItemCurrency;

  protected itemForm: FormGroup = this.fb.group({
    code: [''],
    name: ['', [Validators.required, Validators.maxLength(200)]],
    description: [''],
    itemType: ['RAW_MATERIAL', [Validators.required]],
    uom: ['UNIT', [Validators.required]],
    safetyStock: [0, [Validators.required, Validators.min(0)]],
    leadTimeDays: [1, [Validators.required, Validators.min(0)]],
    standardCost: [0, [Validators.required, Validators.min(0)]],
    costCurrency: ['BOB', [Validators.required]],
    salePrice: [null, [Validators.min(0)]],
    saleCurrency: ['BOB'],
    expirationDate: [null],
    allowBackorder: [false],
    preferredSupplierId: [null],
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isDetailOpen()) {
      this.closeDetailModal();
    } else if (this.isModalOpen()) {
      this.closeModal();
    }
  }

  ngOnInit(): void {
    this.loadItems();
    this.loadProductUsage();
    if (this.auth.hasAnyRole(['ROLE_ADMIN', 'ROLE_PLANNER', 'ROLE_PURCHASER'])) {
      this.loadSuppliers();
    }
  }

  protected loadProductUsage(): void {
    this.orgSvc.getCurrent().subscribe({
      next: (d) => {
        this.productUsage.set(d.usage?.products || null);
      },
      error: () => {
        this.productUsage.set(null);
      }
    });
  }

  protected isAtLimit(u: ResourceUsage | null): boolean {
    return !!u && !u.unlimited && u.limit != null && u.used >= u.limit;
  }

  protected usageLabel(u: ResourceUsage | null): string {
    if (!u) return '';
    return u.unlimited ? `${u.used} · Ilimitado` : `${u.used} de ${u.limit}`;
  }

  protected loadItems(pageNumber = 0): void {
    this.loading.set(true);
    this.error.set(null);

    const type = this.filterType() || undefined;
    const search = this.searchQuery().trim() || undefined;
    const status = this.filterStatus();
    const isActive = status === 'ALL' ? undefined : (status === 'ACTIVE');
    const supplierId = this.filterSupplier() || undefined;
    const uom = this.filterUom() || undefined;

    this.itemSvc.getAll(pageNumber, 20, type, search, isActive, supplierId, uom).subscribe({
      next: (p) => {
        this.page.set(p);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(e.message || 'Error al cargar los artículos');
        this.loading.set(false);
      },
    });
  }

  protected onFilterChange(): void {
    this.loadItems(0);
  }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.filterType.set('');
    this.filterStatus.set('ALL');
    this.filterSupplier.set(null);
    this.filterUom.set('');
    this.loadItems(0);
  }

  protected loadSuppliers(): void {
    this.supplierSvc.getAll(0, 100).subscribe({
      next: (res) => {
        this.suppliers.set(res.content || []);
      },
      error: () => {
        // Silencioso ante fallos secundarios
      },
    });
  }

  protected toggleItemStatus(item: Item, event?: Event): void {
    if (event) event.stopPropagation();
    this.notification.set(null);

    this.itemSvc.toggleStatus(item.id).subscribe({
      next: (updated) => {
        if (!updated.isActive) {
          this.notification.set(`El artículo "${updated.name}" fue desactivado. Todas las listas de materiales (BOM) activas donde participaba han sido desactivadas automáticamente.`);
        } else {
          this.notification.set(`El artículo "${updated.name}" fue activado. Nota: Las BOMs asociadas permanecen inactivas hasta que sean revisadas y reactivadas por el administrador.`);
        }
        this.loadItems(this.page()?.number || 0);
      },
      error: (err: any) => {
        alert(err.error?.error?.message || err.message || 'Error al cambiar estado del artículo');
      }
    });
  }

  protected deleteItem(item: Item, event?: Event): void {
    if (event) event.stopPropagation();
    if (!confirm(`¿Está seguro de eliminar el artículo "${item.name}"? Solo se permitirá si no tiene historial ni dependencias (BOM, stock, movimientos, pedidos).`)) {
      return;
    }

    this.itemSvc.delete(item.id).subscribe({
      next: () => {
        this.notification.set(`El artículo "${item.name}" ha sido eliminado exitosamente.`);
        this.loadItems(this.page()?.number || 0);
      },
      error: (err: any) => {
        const msg = err.error?.error?.message || err.error?.message || err.message || 'No se puede eliminar el artículo.';
        alert(msg);
      }
    });
  }

  // ── Create / Edit Modal ─────────────────────────────────────────
  protected openCreateModal(): void {
    this.isEditing.set(false);
    this.editingId.set(null);
    this.formError.set(null);
    this.selectedImageFile.set(null);
    this.imagePreviewUrl.set(null);
    this.itemForm.reset({
      code: '',
      name: '',
      description: '',
      itemType: 'RAW_MATERIAL',
      uom: 'UNIT',
      safetyStock: 0,
      leadTimeDays: 1,
      standardCost: 0,
      costCurrency: 'BOB',
      salePrice: null,
      saleCurrency: 'BOB',
      expirationDate: null,
      allowBackorder: false,
      preferredSupplierId: null,
    });
    this.isModalOpen.set(true);
  }

  protected openEditModal(item: Item, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.isEditing.set(true);
    this.editingId.set(item.id);
    this.formError.set(null);
    this.itemForm.reset({
      code: item.code,
      name: item.name,
      description: item.description ?? '',
      itemType: item.itemType,
      uom: item.uom,
      safetyStock: item.safetyStock ?? 0,
      leadTimeDays: item.leadTimeDays ?? 0,
      standardCost: item.standardCost ?? 0,
      costCurrency: item.costCurrency || 'BOB',
      salePrice: item.salePrice ?? null,
      saleCurrency: item.saleCurrency || 'BOB',
      expirationDate: item.expirationDate ?? null,
      allowBackorder: !!item.allowBackorder,
      preferredSupplierId: item.preferredSupplier?.id ?? null,
    });
    this.selectedImageFile.set(null);
    this.imagePreviewUrl.set(item.imageUrl || null);
    this.isModalOpen.set(true);
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        alert('Formato de imagen no válido. Solo se admiten JPG, PNG y WEBP.');
        input.value = '';
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        alert('El archivo excede el tamaño máximo permitido de 25 MB.');
        input.value = '';
        return;
      }
      this.selectedImageFile.set(file);
      const reader = new FileReader();
      reader.onload = () => this.imagePreviewUrl.set(reader.result as string);
      reader.readAsDataURL(file);
    }
  }

  protected uploadSelectedImage(itemId: number): void {
    const file = this.selectedImageFile();
    if (!file) return;
    this.uploadingImage.set(true);
    this.itemSvc.uploadImage(itemId, file).subscribe({
      next: (updated) => {
        this.uploadingImage.set(false);
        this.selectedImageFile.set(null);
        this.notification.set(`Imagen subida exitosamente para el artículo "${updated.name}".`);
        this.loadItems(this.page()?.number || 0);
        if (this.isDetailOpen() && this.detailItem()?.id === itemId) {
          this.detailItem.set(updated);
        }
      },
      error: (err) => {
        this.uploadingImage.set(false);
        alert(err.error?.error?.message || err.message || 'Error al subir la imagen.');
      }
    });
  }

  protected removeImage(itemId: number): void {
    if (!confirm('¿Desea eliminar la imagen de este artículo?')) return;
    this.itemSvc.deleteImage(itemId).subscribe({
      next: (updated) => {
        this.selectedImageFile.set(null);
        this.imagePreviewUrl.set(null);
        this.notification.set(`Imagen eliminada del artículo "${updated.name}".`);
        this.loadItems(this.page()?.number || 0);
        if (this.isDetailOpen() && this.detailItem()?.id === itemId) {
          this.detailItem.set(updated);
        }
      },
      error: (err) => {
        alert(err.error?.error?.message || err.message || 'Error al eliminar la imagen.');
      }
    });
  }

  protected closeModal(): void {
    this.isModalOpen.set(false);
    this.submitting.set(false);
    this.formError.set(null);
    this.selectedImageFile.set(null);
    this.imagePreviewUrl.set(null);
    this.itemForm.reset();
  }

  protected onSubmit(): void {
    if (this.itemForm.invalid) {
      this.itemForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.formError.set(null);
    const val = this.itemForm.getRawValue();

    const payload: CreateItemRequest = {
      code: this.isEditing() ? (val.code?.trim() || undefined) : undefined,
      name: val.name.trim(),
      description: val.description?.trim() || null,
      itemType: val.itemType,
      uom: val.uom,
      safetyStock: Number(val.safetyStock) || 0,
      leadTimeDays: Number(val.leadTimeDays) || 0,
      standardCost: Number(val.standardCost) || 0,
      costCurrency: val.costCurrency || 'BOB',
      salePrice: val.salePrice !== null && val.salePrice !== '' && val.salePrice !== undefined ? Number(val.salePrice) : null,
      saleCurrency: val.saleCurrency || 'BOB',
      expirationDate: val.expirationDate ? String(val.expirationDate).trim() : null,
      allowBackorder: !!val.allowBackorder,
      preferredSupplierId: val.preferredSupplierId ? Number(val.preferredSupplierId) : null,
    };

    const pendingFile = this.selectedImageFile();

    if (this.isEditing()) {
      const id = this.editingId()!;
      this.itemSvc.update(id, payload).pipe(
        switchMap((updated) => {
          if (!pendingFile) return of({ item: updated, imageError: null as string | null });
          return this.itemSvc.uploadImage(id, pendingFile).pipe(
            switchMap(withImg => of({ item: withImg, imageError: null as string | null })),
            catchError(imgErr => of({
              item: updated,
              imageError: imgErr?.error?.error?.message || imgErr?.message || 'Error al subir la fotografía.'
            }))
          );
        })
      ).subscribe({
        next: ({ item, imageError }) => {
          this.submitting.set(false);
          this.closeModal();
          this.loadItems(this.page()?.number || 0);
          if (imageError) {
            this.notification.set(`Artículo "${item.name}" actualizado, pero no se pudo subir la imagen: ${imageError}`);
          } else {
            this.notification.set(`Artículo "${item.name}" actualizado correctamente.`);
          }
        },
        error: (err) => {
          this.submitting.set(false);
          this.formError.set(err.error?.error?.message || err.message || 'Error al actualizar el artículo');
        },
      });
    } else {
      this.itemSvc.create(payload).pipe(
        switchMap((created) => {
          if (!pendingFile) return of({ item: created, imageError: null as string | null });
          return this.itemSvc.uploadImage(created.id, pendingFile).pipe(
            switchMap(withImg => of({ item: withImg, imageError: null as string | null })),
            catchError(imgErr => of({
              item: created,
              imageError: imgErr?.error?.error?.message || imgErr?.message || 'Error al subir la fotografía.'
            }))
          );
        })
      ).subscribe({
        next: ({ item, imageError }) => {
          this.submitting.set(false);
          this.closeModal();
          this.loadItems(0);
          if (imageError) {
            this.notification.set(`Artículo "${item.name}" creado, pero no se pudo subir la imagen: ${imageError}`);
          } else {
            this.notification.set(`Artículo "${item.name}" creado correctamente.`);
          }
        },
        error: (err) => {
          this.submitting.set(false);
          this.formError.set(err.error?.error?.message || err.message || 'Error al crear el artículo');
        },
      });
    }
  }

  protected clearSelectedImage(): void {
    this.selectedImageFile.set(null);
    if (this.isEditing() && this.editingId()) {
      const existing = this.page()?.content?.find(i => i.id === this.editingId())?.imageUrl || null;
      this.imagePreviewUrl.set(existing);
    } else {
      this.imagePreviewUrl.set(null);
    }
  }

  protected clearExpirationDate(): void {
    this.itemForm.patchValue({ expirationDate: null });
  }

  protected isExpiringOrExpired(dateStr?: string | null): 'EXPIRED' | 'SOON' | 'OK' | null {
    if (!dateStr) return null;
    const target = new Date(dateStr + 'T00:00:00');
    if (isNaN(target.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'EXPIRED';
    if (diffDays <= 30) return 'SOON';
    return 'OK';
  }

  protected resolveItemPreviewUrl(url?: string | null): string {
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    return this.resolveMediaUrl(url);
  }

  // ── Quick Detail Modal (Stock breakdown) ─────────────────────────
  protected openDetailModal(item: Item): void {
    this.detailItem.set(item);
    this.isDetailOpen.set(true);
    this.loadingDetail.set(true);
    this.detailError.set(null);

    this.itemSvc.getById(item.id).subscribe({
      next: (fullItem) => {
        this.detailItem.set(fullItem);
        this.loadingDetail.set(false);
      },
      error: (err) => {
        this.detailError.set(err.error?.error?.message || err.message || 'Error al consultar el stock');
        this.loadingDetail.set(false);
      },
    });
  }

  protected closeDetailModal(): void {
    this.isDetailOpen.set(false);
    this.detailItem.set(null);
    this.detailError.set(null);
  }

  protected isFieldInvalid(fieldName: string): boolean {
    const field = this.itemForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }
}
