import { Component, inject, signal, computed, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { InventoryService } from '../../../core/services/inventory.service';
import { ItemService } from '../../../core/services/item.service';
import { ReportExportService } from '../../../core/services/report-export.service';
import {
  InventoryStock,
  InventoryMovement,
  Warehouse,
  MovementType,
  MovementRequest,
  MOVEMENT_TYPE_LABELS,
  MOVEMENT_TYPE_COLORS,
} from '../../../models/inventory.models';
import { Item } from '../../../models/item.models';
import { PageResponse } from '../../../models/api.models';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-inventory-stock',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './inventory-stock.component.html',
})
export class InventoryStockComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly invSvc = inject(InventoryService);
  private readonly itemSvc = inject(ItemService);
  private readonly reportExport = inject(ReportExportService);
  protected readonly auth = inject(AuthService);

  // Active View Tab: 'stock' | 'kardex'
  protected readonly activeTab = signal<'stock' | 'kardex'>('stock');

  // Stock State
  protected readonly stockPage = signal<PageResponse<InventoryStock> | null>(null);
  protected readonly loadingStock = signal(true);
  protected readonly stockError = signal<string | null>(null);
  protected readonly criticalOnly = signal(false);
  protected readonly selectedStockWarehouseId = signal<number | null>(null);
  protected readonly criticalCount = computed(() =>
    (this.stockPage()?.content || []).filter(s => s.isLowStock || (s.stockStatus && s.stockStatus !== 'OK')).length
  );

  // Kardex Movements State
  protected readonly movementsPage = signal<PageResponse<InventoryMovement> | null>(null);
  protected readonly loadingMovements = signal(false);
  protected readonly movementsError = signal<string | null>(null);

  // Kardex Filter State
  protected readonly selectedKardexWarehouseId = signal<number | null>(null);
  protected readonly selectedKardexItemId = signal<number | null>(null);

  // Catalogs for Dropdowns
  protected readonly warehouses = signal<Warehouse[]>([]);
  protected readonly items = signal<Item[]>([]);


  // Movement Modal State
  protected readonly isModalOpen = signal(false);
  protected readonly submitting = signal(false);
  protected readonly modalError = signal<string | null>(null);
  protected readonly isInsufficientStockError = signal(false);

  // Enums and labels
  protected readonly movementTypeLabels = MOVEMENT_TYPE_LABELS;
  protected readonly movementTypeColors = MOVEMENT_TYPE_COLORS;

  protected readonly allowedMovementTypes: MovementType[] = [
    'PURCHASE_RECEIPT',
    'PRODUCTION_CONSUMPTION',
    'INVENTORY_ADJUSTMENT_POSITIVE',
    'INVENTORY_ADJUSTMENT_NEGATIVE',
    'SCRAP_DISPOSAL',
  ];

  protected movementForm: FormGroup = this.fb.group({
    warehouseId: [null, [Validators.required]],
    itemId: [null, [Validators.required]],
    movementType: ['PURCHASE_RECEIPT', [Validators.required]],
    quantity: [1, [Validators.required, Validators.min(0.0001)]],
    reason: ['', [Validators.required, Validators.maxLength(250)]],
    referenceDocument: ['', [Validators.maxLength(100)]],
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isModalOpen()) {
      this.closeModal();
    }
  }

  ngOnInit(): void {
    this.loadStock();
    this.loadCatalogs();
  }

  protected switchTab(tab: 'stock' | 'kardex'): void {
    this.activeTab.set(tab);
    if (tab === 'kardex' && !this.movementsPage()) {
      this.loadMovements();
    }
  }

  protected loadStock(page = 0): void {
    this.loadingStock.set(true);
    this.stockError.set(null);
    const whId = this.selectedStockWarehouseId() ?? undefined;
    this.invSvc.getStock(whId, page, 30, this.criticalOnly()).subscribe({
      next: (p) => {
        this.stockPage.set(p);
        this.loadingStock.set(false);
      },
      error: (e) => {
        this.stockError.set(e.message || 'Error al cargar el inventario');
        this.loadingStock.set(false);
      },
    });
  }

  protected toggleCriticalOnly(): void {
    this.criticalOnly.set(!this.criticalOnly());
    this.loadStock(0);
  }

  protected onStockWarehouseChange(event: Event): void {
    const rawVal = (event.target as HTMLSelectElement).value;
    const parsed = (rawVal && rawVal !== 'null' && rawVal !== '') ? Number(rawVal) : null;
    this.selectedStockWarehouseId.set(parsed);
    this.loadStock(0);
  }

  protected exportReport(format: 'pdf' | 'xlsx'): void {
    this.reportExport.download('/reports/inventory/export', format, 'inventario_stock');
  }

  protected loadMovements(page = 0): void {
    this.loadingMovements.set(true);
    this.movementsError.set(null);
    const itemId = this.selectedKardexItemId() ?? undefined;
    const warehouseId = this.selectedKardexWarehouseId() ?? undefined;

    this.invSvc.getMovements(itemId, warehouseId, page, 30).subscribe({
      next: (p) => {
        this.movementsPage.set(p);
        this.loadingMovements.set(false);
      },
      error: (e) => {
        this.movementsError.set(e.message || 'Error al cargar los movimientos del Kardex');
        this.loadingMovements.set(false);
      },
    });
  }

  protected onKardexWarehouseChange(event: Event): void {
    const rawVal = (event.target as HTMLSelectElement).value;
    const parsed = (rawVal && rawVal !== 'null' && rawVal !== '') ? Number(rawVal) : null;
    this.selectedKardexWarehouseId.set(parsed);
    this.loadMovements(0);
  }

  protected onKardexItemChange(event: Event): void {
    const rawVal = (event.target as HTMLSelectElement).value;
    const parsed = (rawVal && rawVal !== 'null' && rawVal !== '') ? Number(rawVal) : null;
    this.selectedKardexItemId.set(parsed);
    this.loadMovements(0);
  }

  protected clearKardexFilters(): void {
    this.selectedKardexWarehouseId.set(null);
    this.selectedKardexItemId.set(null);
    this.loadMovements(0);
  }


  protected loadCatalogs(): void {
    this.invSvc.getWarehouses().subscribe({
      next: (w) => this.warehouses.set(w || []),
      error: () => {},
    });

    this.itemSvc.getAll(0, 100).subscribe({
      next: (res) => this.items.set(res.content || []),
      error: () => {},
    });
  }

  // ── Modal Actions ───────────────────────────────────────────────
  protected openMovementModal(): void {
    this.modalError.set(null);
    this.isInsufficientStockError.set(false);

    const defaultWarehouseId = this.warehouses().length > 0 ? this.warehouses()[0].id : null;
    const defaultItemId = this.items().length > 0 ? this.items()[0].id : null;

    this.movementForm.reset({
      warehouseId: defaultWarehouseId,
      itemId: defaultItemId,
      movementType: 'PURCHASE_RECEIPT',
      quantity: 1,
      reason: '',
      referenceDocument: '',
    });

    this.isModalOpen.set(true);
  }

  protected closeModal(): void {
    this.isModalOpen.set(false);
    this.submitting.set(false);
    this.modalError.set(null);
    this.isInsufficientStockError.set(false);
    this.movementForm.reset();
  }

  protected onSubmitMovement(): void {
    if (this.movementForm.invalid) {
      this.movementForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.modalError.set(null);
    this.isInsufficientStockError.set(false);
    const formVal = this.movementForm.getRawValue();

    const payload: MovementRequest = {
      warehouseId: Number(formVal.warehouseId),
      itemId: Number(formVal.itemId),
      movementType: formVal.movementType,
      quantity: Number(formVal.quantity),
      reason: formVal.reason.trim(),
      referenceDocument: formVal.referenceDocument?.trim() || undefined,
    };

    this.invSvc.createMovement(payload).subscribe({
      next: () => {
        this.submitting.set(false);
        this.closeModal();
        this.loadStock();
        if (this.activeTab() === 'kardex' || this.movementsPage()) {
          this.loadMovements();
        }
      },
      error: (err) => {
        this.submitting.set(false);
        const errCode = err.error?.error?.code;
        const errMsg = err.error?.error?.message || err.message || 'Error al procesar el movimiento';

        if (errCode === 'INSUFFICIENT_STOCK' || errMsg.toLowerCase().includes('insufficient') || errMsg.toLowerCase().includes('insuficiente')) {
          this.isInsufficientStockError.set(true);
          this.modalError.set(errMsg);
        } else {
          this.isInsufficientStockError.set(false);
          this.modalError.set(errMsg);
        }
      },
    });
  }

  protected isFieldInvalid(fieldName: string): boolean {
    const field = this.movementForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }
}
