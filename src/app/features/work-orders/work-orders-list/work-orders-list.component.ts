import { Component, OnInit, inject, signal, HostListener } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../auth/auth.service';
import { WorkOrderService } from '../../../core/services/work-order.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { ItemService } from '../../../core/services/item.service';
import { MrpService } from '../../../core/services/mrp.service';
import { ReportExportService } from '../../../core/services/report-export.service';
import {
  WorkOrderDTO,
  WorkOrderStatus,
  WO_STATUS_COLORS,
  WO_STATUS_LABELS,
} from '../../../models/work-order.models';
import { Warehouse } from '../../../models/inventory.models';
import { Item } from '../../../models/item.models';
import { MrpRunListDTO } from '../../../models/mrp.models';
import { PageResponse } from '../../../models/api.models';

@Component({
  selector: 'app-work-orders-list',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe],
  templateUrl: './work-orders-list.component.html',
})
export class WorkOrdersListComponent implements OnInit {
  private readonly woService = inject(WorkOrderService);
  private readonly inventoryService = inject(InventoryService);
  private readonly itemService = inject(ItemService);
  private readonly mrpService = inject(MrpService);
  private readonly reportExport = inject(ReportExportService);
  protected readonly auth = inject(AuthService);

  protected readonly page = signal<PageResponse<WorkOrderDTO> | null>(null);
  protected readonly loading = signal<boolean>(true);
  protected readonly error = signal<string | null>(null);
  protected readonly feedback = signal<string | null>(null);

  protected readonly warehouses = signal<Warehouse[]>([]);
  protected readonly manufacturableItems = signal<Item[]>([]);
  protected readonly mrpRuns = signal<MrpRunListDTO[]>([]);

  // Filters
  protected statusFilter: WorkOrderStatus | '' = '';
  protected itemFilter: number | null = null;
  protected searchFilter = '';

  // Modals
  protected readonly selectedWo = signal<WorkOrderDTO | null>(null);
  protected readonly isCreateOpen = signal<boolean>(false);
  protected readonly isMrpModalOpen = signal<boolean>(false);
  protected readonly consumingWo = signal<WorkOrderDTO | null>(null);
  protected readonly completingWo = signal<WorkOrderDTO | null>(null);
  protected readonly busy = signal<boolean>(false);
  protected readonly modalError = signal<string | null>(null);

  // Create form
  protected createItemId: number | null = null;
  protected createWarehouseId: number | null = null;
  protected createQuantity = 10;
  protected createStartDate = '';
  protected createEndDate = '';
  protected createNotes = '';

  // MRP modal
  protected selectedMrpRunId: number | null = null;

  // Consume modal
  protected consumeNotes = '';
  protected consumeLines: {
    componentItemId: number;
    componentCode: string;
    componentName: string;
    componentUom: string;
    remaining: number;
    quantity: number;
  }[] = [];

  // Complete modal
  protected completeQuantity = 0;
  protected completeMarkCompleted = true;
  protected completeNotes = '';

  protected readonly statusLabels = WO_STATUS_LABELS;
  protected readonly statusColors = WO_STATUS_COLORS;

  ngOnInit(): void {
    this.loadOrders(0);
    this.inventoryService.getWarehouses(false).subscribe({ next: list => this.warehouses.set(list), error: () => {} });
    this.itemService.getAll(0, 200, undefined, undefined, true).subscribe({
      next: p => {
        const list = (p.content || []).filter(i => i.itemType === 'FINISHED_GOOD' || i.itemType === 'WORK_IN_PROGRESS');
        this.manufacturableItems.set(list);
      },
      error: () => {},
    });
    this.mrpService.getAll(0, 50).subscribe({ next: p => this.mrpRuns.set(p.content || []), error: () => {} });
  }

  protected canOperateWarehouseOrProduction(): boolean {
    return this.auth.canWrite('WORK_ORDERS') || this.auth.canWrite('INVENTORY');
  }

  protected loadOrders(pageNum = 0): void {
    this.loading.set(true);
    this.error.set(null);
    this.woService.getAll(pageNum, 20, this.statusFilter, this.itemFilter, this.searchFilter).subscribe({
      next: res => {
        this.page.set(res);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(err.error?.error?.message || err.error?.message || 'Error al cargar órdenes de fabricación.');
        this.loading.set(false);
      },
    });
  }

  protected currentPageIndex(): number {
    return this.page()?.pageNumber ?? this.page()?.number ?? 0;
  }

  protected exportPdf(): void {
    this.reportExport.exportWorkOrders('pdf');
  }

  protected exportExcel(): void {
    this.reportExport.exportWorkOrders('xlsx');
  }

  protected openCreateModal(): void {
    this.modalError.set(null);
    this.createItemId = this.manufacturableItems()[0]?.id ?? null;
    this.createWarehouseId = this.warehouses()[0]?.id ?? null;
    this.createQuantity = 10;
    this.createStartDate = '';
    this.createEndDate = '';
    this.createNotes = '';
    this.isCreateOpen.set(true);
  }

  protected submitCreate(): void {
    if (!this.createItemId || !this.createWarehouseId || !this.createQuantity || this.createQuantity <= 0) {
      this.modalError.set('Artículo, almacén y cantidad (> 0) son obligatorios.');
      return;
    }

    this.busy.set(true);
    this.modalError.set(null);
    this.woService.create({
      itemId: Number(this.createItemId),
      warehouseId: Number(this.createWarehouseId),
      quantity: Number(this.createQuantity),
      startDate: this.createStartDate || null,
      endDate: this.createEndDate || null,
      notes: this.createNotes.trim() || null,
    }).subscribe({
      next: created => {
        this.busy.set(false);
        this.isCreateOpen.set(false);
        this.feedback.set(`Orden de fabricación ${created.code} creada correctamente.`);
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
    this.woService.generateFromMrp(Number(this.selectedMrpRunId)).subscribe({
      next: created => {
        this.busy.set(false);
        this.isMrpModalOpen.set(false);
        this.feedback.set(`Se generaron ${created.length} órdenes de fabricación sugeridas.`);
        this.loadOrders(0);
      },
      error: err => {
        this.busy.set(false);
        this.modalError.set(err.error?.error?.message || err.error?.message || 'Error al generar desde MRP.');
      },
    });
  }

  protected releaseWo(wo: WorkOrderDTO): void {
    this.runTransition(this.woService.release(wo.id), `Orden ${wo.code} autorizada.`);
  }

  protected startWo(wo: WorkOrderDTO): void {
    this.runTransition(this.woService.start(wo.id), `Orden ${wo.code} iniciada en producción.`);
  }

  protected cancelWo(wo: WorkOrderDTO): void {
    this.runTransition(this.woService.cancel(wo.id), `Orden ${wo.code} cancelada.`);
  }

  private runTransition(obs: any, msg: string): void {
    this.busy.set(true);
    this.error.set(null);
    obs.subscribe({
      next: (updated: WorkOrderDTO) => {
        this.busy.set(false);
        this.feedback.set(msg);
        if (this.selectedWo()?.id === updated.id) {
          this.selectedWo.set(updated);
        }
        this.loadOrders(this.currentPageIndex());
      },
      error: (err: any) => {
        this.busy.set(false);
        this.error.set(err.error?.error?.message || err.error?.message || 'Error al actualizar estado.');
      },
    });
  }

  protected openConsumeModal(wo: WorkOrderDTO): void {
    this.modalError.set(null);
    this.consumeNotes = '';
    this.consumeLines = (wo.details || [])
      .filter(d => d.remainingQuantity > 0)
      .map(d => ({
        componentItemId: d.componentItemId,
        componentCode: d.componentCode,
        componentName: d.componentName,
        componentUom: d.componentUom,
        remaining: d.remainingQuantity,
        quantity: d.remainingQuantity,
      }));
    this.consumingWo.set(wo);
  }

  protected submitConsume(): void {
    const wo = this.consumingWo();
    if (!wo) return;
    const lines = this.consumeLines
      .filter(l => Number(l.quantity) > 0)
      .map(l => ({
        componentItemId: l.componentItemId,
        quantity: Number(l.quantity),
      }));
    if (lines.length === 0) {
      this.modalError.set('Ingrese al menos una cantidad mayor a cero para consumir.');
      return;
    }

    this.busy.set(true);
    this.modalError.set(null);
    this.woService.consume(wo.id, {
      notes: this.consumeNotes.trim() || null,
      lines,
    }).subscribe({
      next: updated => {
        this.busy.set(false);
        this.consumingWo.set(null);
        this.feedback.set(`Consumo registrado para ${updated.code} en Kardex.`);
        if (this.selectedWo()?.id === updated.id) {
          this.selectedWo.set(updated);
        }
        this.loadOrders(this.currentPageIndex());
      },
      error: err => {
        this.busy.set(false);
        this.modalError.set(err.error?.error?.message || err.error?.message || 'Error al consumir insumos.');
      },
    });
  }

  protected openCompleteModal(wo: WorkOrderDTO): void {
    this.modalError.set(null);
    this.completeQuantity = wo.remainingQuantity > 0 ? wo.remainingQuantity : wo.quantity;
    this.completeMarkCompleted = true;
    this.completeNotes = '';
    this.completingWo.set(wo);
  }

  protected submitComplete(): void {
    const wo = this.completingWo();
    if (!wo) return;
    if (!this.completeQuantity || Number(this.completeQuantity) <= 0) {
      this.modalError.set('La cantidad producida debe ser mayor a cero.');
      return;
    }

    this.busy.set(true);
    this.modalError.set(null);
    this.woService.complete(wo.id, {
      producedQuantity: Number(this.completeQuantity),
      markCompleted: this.completeMarkCompleted,
      notes: this.completeNotes.trim() || null,
    }).subscribe({
      next: updated => {
        this.busy.set(false);
        this.completingWo.set(null);
        this.feedback.set(`Producción registrada para ${updated.code} (estado: ${this.statusLabels[updated.status]}).`);
        if (this.selectedWo()?.id === updated.id) {
          this.selectedWo.set(updated);
        }
        this.loadOrders(this.currentPageIndex());
      },
      error: err => {
        this.busy.set(false);
        this.modalError.set(err.error?.error?.message || err.error?.message || 'Error al completar fabricación.');
      },
    });
  }

  @HostListener('keydown.escape')
  onEscape(): void {
    this.selectedWo.set(null);
    this.isCreateOpen.set(false);
    this.isMrpModalOpen.set(false);
    this.consumingWo.set(null);
    this.completingWo.set(null);
  }
}
