import { Component, OnInit, inject, signal, HostListener } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../auth/auth.service';
import { BatchService } from '../../../core/services/batch.service';
import { SupplierService } from '../../../core/services/supplier.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { ItemService } from '../../../core/services/item.service';
import {
  BatchDTO,
  BatchStatus,
  BATCH_STATUS_COLORS,
  BATCH_STATUS_LABELS,
} from '../../../models/batch.models';
import { Supplier } from '../../../models/supplier.models';
import { Warehouse } from '../../../models/inventory.models';
import { Item } from '../../../models/item.models';
import { PageResponse } from '../../../models/api.models';

@Component({
  selector: 'app-batches-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe],
  templateUrl: './batches-list.component.html',
})
export class BatchesListComponent implements OnInit {
  private readonly batchService = inject(BatchService);
  private readonly supplierService = inject(SupplierService);
  private readonly inventoryService = inject(InventoryService);
  private readonly itemService = inject(ItemService);
  protected readonly auth = inject(AuthService);

  protected readonly page = signal<PageResponse<BatchDTO> | null>(null);
  protected readonly loading = signal<boolean>(true);
  protected readonly error = signal<string | null>(null);
  protected readonly feedback = signal<string | null>(null);

  protected readonly suppliers = signal<Supplier[]>([]);
  protected readonly warehouses = signal<Warehouse[]>([]);
  protected readonly items = signal<Item[]>([]);

  // Filters
  protected statusFilter: BatchStatus | '' = '';
  protected supplierFilter: number | null = null;
  protected warehouseFilter: number | null = null;
  protected expiringSoonOnly = false;
  protected searchFilter = '';

  // Modals
  protected readonly selectedBatch = signal<BatchDTO | null>(null);
  protected readonly isCreateOpen = signal<boolean>(false);
  protected readonly busy = signal<boolean>(false);
  protected readonly modalError = signal<string | null>(null);

  // Create form
  protected createBatchNumber = '';
  protected createSupplierId: number | null = null;
  protected createWarehouseId: number | null = null;
  protected createNotes = '';
  protected createLines: { itemId: number | null; quantityReceived: number; unitCost: number; expirationDate: string }[] = [
    { itemId: null, quantityReceived: 10, unitCost: 0, expirationDate: '' },
  ];

  protected readonly statusLabels = BATCH_STATUS_LABELS;
  protected readonly statusColors = BATCH_STATUS_COLORS;

  ngOnInit(): void {
    this.loadBatches(0);
    this.supplierService.getAll(0, 100).subscribe({ next: p => this.suppliers.set(p.content || []), error: () => {} });
    this.inventoryService.getWarehouses(false).subscribe({ next: list => this.warehouses.set(list), error: () => {} });
    this.itemService.getAll(0, 200, undefined, undefined, true).subscribe({ next: p => this.items.set(p.content || []), error: () => {} });
  }

  protected loadBatches(pageNum = 0): void {
    this.loading.set(true);
    this.error.set(null);
    this.batchService.getAll(
      pageNum,
      20,
      this.statusFilter,
      this.supplierFilter,
      this.warehouseFilter,
      this.expiringSoonOnly,
      this.searchFilter
    ).subscribe({
      next: res => {
        this.page.set(res);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(err.error?.error?.message || err.error?.message || 'Error al cargar lotes.');
        this.loading.set(false);
      },
    });
  }

  protected currentPageIndex(): number {
    return this.page()?.pageNumber ?? this.page()?.number ?? 0;
  }

  protected openCreateModal(): void {
    this.modalError.set(null);
    this.createBatchNumber = '';
    this.createSupplierId = this.suppliers()[0]?.id ?? null;
    this.createWarehouseId = this.warehouses()[0]?.id ?? null;
    this.createNotes = '';
    this.createLines = [{ itemId: null, quantityReceived: 10, unitCost: 0, expirationDate: '' }];
    this.isCreateOpen.set(true);
  }

  protected addCreateLine(): void {
    this.createLines = [...this.createLines, { itemId: null, quantityReceived: 1, unitCost: 0, expirationDate: '' }];
  }

  protected removeCreateLine(index: number): void {
    if (this.createLines.length > 1) {
      this.createLines = this.createLines.filter((_, idx) => idx !== index);
    }
  }

  protected onCreateItemChange(index: number): void {
    const line = this.createLines[index];
    const item = this.items().find(i => i.id === Number(line.itemId));
    if (item && item.standardCost != null) {
      line.unitCost = item.standardCost;
    }
  }

  protected submitCreate(): void {
    if (!this.createBatchNumber.trim() || !this.createSupplierId || !this.createWarehouseId) {
      this.modalError.set('Número de lote, proveedor y almacén son obligatorios.');
      return;
    }
    const items = this.createLines
      .filter(l => l.itemId && Number(l.quantityReceived) > 0)
      .map(l => ({
        itemId: Number(l.itemId),
        quantityReceived: Number(l.quantityReceived),
        unitCost: Number(l.unitCost || 0),
        expirationDate: l.expirationDate || null,
      }));
    if (items.length === 0) {
      this.modalError.set('Agregue al menos un artículo válido al lote.');
      return;
    }

    this.busy.set(true);
    this.modalError.set(null);
    this.batchService.create({
      batchNumber: this.createBatchNumber.trim(),
      supplierId: Number(this.createSupplierId),
      warehouseId: Number(this.createWarehouseId),
      notes: this.createNotes.trim() || null,
      items,
    }).subscribe({
      next: created => {
        this.busy.set(false);
        this.isCreateOpen.set(false);
        this.feedback.set(`Lote ${created.batchNumber} registrado con impacto en Kardex.`);
        this.loadBatches(0);
      },
      error: err => {
        this.busy.set(false);
        this.modalError.set(err.error?.error?.message || err.error?.message || 'Error al registrar lote.');
      },
    });
  }

  protected changeStatus(batch: BatchDTO, status: BatchStatus): void {
    this.busy.set(true);
    this.error.set(null);
    this.batchService.updateStatus(batch.id, status).subscribe({
      next: updated => {
        this.busy.set(false);
        this.feedback.set(`Estado del lote ${updated.batchNumber} actualizado a ${this.statusLabels[updated.status]}.`);
        if (this.selectedBatch()?.id === updated.id) {
          this.selectedBatch.set(updated);
        }
        this.loadBatches(this.currentPageIndex());
      },
      error: err => {
        this.busy.set(false);
        this.error.set(err.error?.error?.message || err.error?.message || 'Error al actualizar estado del lote.');
      },
    });
  }

  @HostListener('keydown.escape')
  onEscape(): void {
    this.selectedBatch.set(null);
    this.isCreateOpen.set(false);
  }
}
