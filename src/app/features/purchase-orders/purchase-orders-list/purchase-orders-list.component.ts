import { Component, OnInit, inject, signal, HostListener } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../auth/auth.service';
import { PurchaseOrderService } from '../../../core/services/purchase-order.service';
import { SupplierService } from '../../../core/services/supplier.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { ItemService } from '../../../core/services/item.service';
import { MrpService } from '../../../core/services/mrp.service';
import { ReportExportService } from '../../../core/services/report-export.service';
import {
  PurchaseOrderDTO,
  PurchaseOrderStatus,
  PO_STATUS_COLORS,
  PO_STATUS_LABELS,
} from '../../../models/purchase-order.models';
import { Supplier } from '../../../models/supplier.models';
import { Warehouse } from '../../../models/inventory.models';
import { Item } from '../../../models/item.models';
import { MrpRunListDTO } from '../../../models/mrp.models';
import { PageResponse } from '../../../models/api.models';

@Component({
  selector: 'app-purchase-orders-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe],
  templateUrl: './purchase-orders-list.component.html',
})
export class PurchaseOrdersListComponent implements OnInit {
  private readonly poService = inject(PurchaseOrderService);
  private readonly supplierService = inject(SupplierService);
  private readonly inventoryService = inject(InventoryService);
  private readonly itemService = inject(ItemService);
  private readonly mrpService = inject(MrpService);
  private readonly reportExport = inject(ReportExportService);
  protected readonly auth = inject(AuthService);

  protected readonly page = signal<PageResponse<PurchaseOrderDTO> | null>(null);
  protected readonly loading = signal<boolean>(true);
  protected readonly error = signal<string | null>(null);
  protected readonly feedback = signal<string | null>(null);

  protected readonly suppliers = signal<Supplier[]>([]);
  protected readonly warehouses = signal<Warehouse[]>([]);
  protected readonly items = signal<Item[]>([]);
  protected readonly mrpRuns = signal<MrpRunListDTO[]>([]);

  // Filters
  protected statusFilter: PurchaseOrderStatus | '' = '';
  protected supplierFilter: number | null = null;
  protected searchFilter = '';

  // Modals
  protected readonly selectedPo = signal<PurchaseOrderDTO | null>(null);
  protected readonly isCreateOpen = signal<boolean>(false);
  protected readonly isMrpModalOpen = signal<boolean>(false);
  protected readonly receivingPo = signal<PurchaseOrderDTO | null>(null);
  protected readonly busy = signal<boolean>(false);
  protected readonly modalError = signal<string | null>(null);

  // Create form model
  protected createSupplierId: number | null = null;
  protected createWarehouseId: number | null = null;
  protected createExpectedDate = '';
  protected createNotes = '';
  protected createLines: { itemId: number | null; quantity: number; unitCost: number }[] = [
    { itemId: null, quantity: 10, unitCost: 0 },
  ];

  // MRP modal
  protected selectedMrpRunId: number | null = null;

  // Receive modal
  protected receiveBatchNumber = '';
  protected receiveNotes = '';
  protected receiveLines: { itemId: number; itemCode: string; itemName: string; remaining: number; quantity: number; expirationDate: string }[] = [];

  protected readonly statusLabels = PO_STATUS_LABELS;
  protected readonly statusColors = PO_STATUS_COLORS;

  ngOnInit(): void {
    this.loadOrders(0);
    this.supplierService.getAll(0, 100).subscribe({ next: p => this.suppliers.set(p.content || []), error: () => {} });
    this.inventoryService.getWarehouses(false).subscribe({ next: list => this.warehouses.set(list), error: () => {} });
    this.itemService.getAll(0, 200, undefined, undefined, true).subscribe({ next: p => this.items.set(p.content || []), error: () => {} });
    this.mrpService.getAll(0, 50).subscribe({ next: p => this.mrpRuns.set(p.content || []), error: () => {} });
  }

  protected canReceive(): boolean {
    return this.auth.canWrite('PURCHASE_ORDERS') || this.auth.canWrite('INVENTORY');
  }

  protected loadOrders(pageNum = 0): void {
    this.loading.set(true);
    this.error.set(null);
    this.poService.getAll(pageNum, 20, this.statusFilter, this.supplierFilter, this.searchFilter).subscribe({
      next: res => {
        this.page.set(res);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(err.error?.error?.message || err.error?.message || 'Error al cargar órdenes de compra.');
        this.loading.set(false);
      },
    });
  }

  protected currentPageIndex(): number {
    return this.page()?.pageNumber ?? this.page()?.number ?? 0;
  }

  protected exportPdf(): void {
    this.reportExport.exportPurchaseOrders('pdf');
  }

  protected exportExcel(): void {
    this.reportExport.exportPurchaseOrders('xlsx');
  }

  protected openCreateModal(): void {
    this.modalError.set(null);
    this.createSupplierId = this.suppliers()[0]?.id ?? null;
    this.createWarehouseId = this.warehouses()[0]?.id ?? null;
    this.createExpectedDate = '';
    this.createNotes = '';
    this.createLines = [{ itemId: null, quantity: 10, unitCost: 0 }];
    this.isCreateOpen.set(true);
  }

  protected addCreateLine(): void {
    this.createLines = [...this.createLines, { itemId: null, quantity: 1, unitCost: 0 }];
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
    if (!this.createSupplierId || !this.createWarehouseId) {
      this.modalError.set('Proveedor y almacén son obligatorios.');
      return;
    }
    const validLines = this.createLines
      .filter(l => l.itemId && l.quantity > 0)
      .map(l => ({ itemId: Number(l.itemId), quantity: Number(l.quantity), unitCost: Number(l.unitCost || 0) }));
    if (validLines.length === 0) {
      this.modalError.set('Agregue al menos una línea válida.');
      return;
    }

    this.busy.set(true);
    this.modalError.set(null);
    this.poService.create({
      supplierId: Number(this.createSupplierId),
      warehouseId: Number(this.createWarehouseId),
      expectedDate: this.createExpectedDate || null,
      notes: this.createNotes || null,
      items: validLines,
    }).subscribe({
      next: created => {
        this.busy.set(false);
        this.isCreateOpen.set(false);
        this.feedback.set(`Orden ${created.code} creada correctamente.`);
        this.loadOrders(0);
      },
      error: err => {
        this.busy.set(false);
        this.modalError.set(err.error?.error?.message || err.error?.message || 'Error al crear la orden.');
      },
    });
  }

  protected openMrpModal(): void {
    this.modalError.set(null);
    this.selectedMrpRunId = this.mrpRuns().find(r => r.status !== 'CANCELLED')?.id ?? null;
    this.isMrpModalOpen.set(true);
  }

  protected submitGenerateFromMrp(): void {
    if (!this.selectedMrpRunId) {
      this.modalError.set('Seleccione una corrida MRP.');
      return;
    }
    this.busy.set(true);
    this.modalError.set(null);
    this.poService.generateFromMrp(Number(this.selectedMrpRunId)).subscribe({
      next: created => {
        this.busy.set(false);
        this.isMrpModalOpen.set(false);
        this.feedback.set(`Se generaron ${created.length} órdenes de compra sugeridas.`);
        this.loadOrders(0);
      },
      error: err => {
        this.busy.set(false);
        this.modalError.set(err.error?.error?.message || err.error?.message || 'Error al generar desde MRP.');
      },
    });
  }

  protected approvePo(po: PurchaseOrderDTO): void {
    this.runTransition(this.poService.approve(po.id), `Orden ${po.code} aprobada.`);
  }

  protected orderPo(po: PurchaseOrderDTO): void {
    this.runTransition(this.poService.order(po.id), `Orden ${po.code} emitida al proveedor.`);
  }

  protected cancelPo(po: PurchaseOrderDTO): void {
    this.runTransition(this.poService.cancel(po.id), `Orden ${po.code} cancelada.`);
  }

  private runTransition(obs: any, msg: string): void {
    this.busy.set(true);
    this.error.set(null);
    obs.subscribe({
      next: (updated: PurchaseOrderDTO) => {
        this.busy.set(false);
        this.feedback.set(msg);
        if (this.selectedPo()?.id === updated.id) {
          this.selectedPo.set(updated);
        }
        this.loadOrders(this.currentPageIndex());
      },
      error: (err: any) => {
        this.busy.set(false);
        this.error.set(err.error?.error?.message || err.error?.message || 'Error al actualizar estado.');
      },
    });
  }

  protected openReceiveModal(po: PurchaseOrderDTO): void {
    this.modalError.set(null);
    this.receiveBatchNumber = '';
    this.receiveNotes = '';
    this.receiveLines = (po.details || [])
      .filter(d => d.remainingQuantity > 0)
      .map(d => ({
        itemId: d.itemId,
        itemCode: d.itemCode,
        itemName: d.itemName,
        remaining: d.remainingQuantity,
        quantity: d.remainingQuantity,
        expirationDate: '',
      }));
    this.receivingPo.set(po);
  }

  protected submitReceive(): void {
    const po = this.receivingPo();
    if (!po) return;
    const lines = this.receiveLines
      .filter(l => Number(l.quantity) > 0)
      .map(l => ({
        itemId: l.itemId,
        quantity: Number(l.quantity),
        expirationDate: l.expirationDate || null,
      }));
    if (lines.length === 0) {
      this.modalError.set('Ingrese al menos una cantidad mayor a cero.');
      return;
    }

    this.busy.set(true);
    this.modalError.set(null);
    this.poService.receive(po.id, {
      batchNumber: this.receiveBatchNumber.trim() || null,
      notes: this.receiveNotes.trim() || null,
      lines,
    }).subscribe({
      next: updated => {
        this.busy.set(false);
        this.receivingPo.set(null);
        this.feedback.set(`Recepción registrada en ${updated.code} (estado: ${this.statusLabels[updated.status]}).`);
        if (this.selectedPo()?.id === updated.id) {
          this.selectedPo.set(updated);
        }
        this.loadOrders(this.currentPageIndex());
      },
      error: err => {
        this.busy.set(false);
        this.modalError.set(err.error?.error?.message || err.error?.message || 'Error al recibir mercadería.');
      },
    });
  }

  @HostListener('keydown.escape')
  onEscape(): void {
    this.selectedPo.set(null);
    this.isCreateOpen.set(false);
    this.isMrpModalOpen.set(false);
    this.receivingPo.set(null);
  }
}
