import { Component, inject, signal, OnInit, HostListener } from '@angular/core';
import { CommonModule, DecimalPipe, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MrpService } from '../../../core/services/mrp.service';
import { BomService } from '../../../core/services/bom.service';
import { MpsService } from '../../../core/services/mps.service';
import { PurchaseOrderService } from '../../../core/services/purchase-order.service';
import { WorkOrderService } from '../../../core/services/work-order.service';
import { ReportExportService } from '../../../core/services/report-export.service';
import {
  MrpCalculationRequestDTO,
  MrpCalculationResultDTO,
  MrpExplosionItemDTO,
  MrpRunCreateDTO,
  MrpRunListDTO,
  MrpRunResponseDTO,
  MRP_STATUS_LABELS,
  MRP_STATUS_COLORS,
} from '../../../models/mrp.models';
import { BomResponseDTO } from '../../../models/bom.models';
import { MpsResponseDTO } from '../../../models/mps.models';
import { PageResponse } from '../../../models/api.models';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-mrp-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DecimalPipe, DatePipe],
  templateUrl: './mrp-list.component.html',
})
export class MrpListComponent implements OnInit {
  private readonly mrpService = inject(MrpService);
  private readonly bomService = inject(BomService);
  private readonly mpsService = inject(MpsService);
  private readonly poService = inject(PurchaseOrderService);
  private readonly woService = inject(WorkOrderService);
  private readonly router = inject(Router);
  private readonly reportExport = inject(ReportExportService);
  private readonly fb = inject(FormBuilder);
  protected readonly auth = inject(AuthService);

  // Tab navigation: 'PLANNER' | 'HISTORY'
  protected readonly activeTab = signal<'PLANNER' | 'HISTORY'>('PLANNER');

  // Available finished products with active BOM
  protected readonly activeBoms = signal<BomResponseDTO[]>([]);
  protected readonly loadingBoms = signal<boolean>(true);
  protected readonly availableMpsPlans = signal<MpsResponseDTO[]>([]);
  protected readonly selectedMpsId = signal<number | null>(null);
  protected readonly isExecutingFromMps = signal<boolean>(false);

  // Date constraints (string direct YYYY-MM-DD)
  protected todayStr: string = '';

  // Planning Form
  protected readonly plannerForm: FormGroup = this.fb.group({
    finishedItemId: [null as number | null, [Validators.required]],
    plannedQuantity: [100, [Validators.required, Validators.min(0.0001)]],
    targetDate: ['', [Validators.required]],
    notes: [''],
  });

  // Simulation state signals
  protected readonly isSimulating = signal<boolean>(false);
  protected readonly simulationResult = signal<MrpCalculationResultDTO | null>(null);
  protected readonly simulationError = signal<string | null>(null);

  // Run execution & persistence state
  protected readonly isExecutingRun = signal<boolean>(false);
  protected readonly runSuccess = signal<MrpRunResponseDTO | null>(null);
  protected readonly runError = signal<string | null>(null);

  // History state signals
  protected readonly historyPage = signal<PageResponse<MrpRunListDTO> | null>(null);
  protected readonly loadingHistory = signal<boolean>(false);
  protected readonly historyError = signal<string | null>(null);

  // Detail Modal for historical run
  protected readonly isDetailModalOpen = signal<boolean>(false);
  protected readonly selectedRunDetail = signal<MrpRunResponseDTO | null>(null);
  protected readonly loadingRunDetail = signal<boolean>(false);

  // Status update state
  protected readonly isUpdatingStatus = signal<boolean>(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly actionSuccess = signal<string | null>(null);

  // Dictionaries
  protected readonly statusLabels = MRP_STATUS_LABELS;
  protected readonly statusColors = MRP_STATUS_COLORS;

  ngOnInit(): void {
    this.initDates();
    this.loadActiveBoms();
    this.loadMpsPlans();
    this.loadHistory();
  }

  loadMpsPlans(): void {
    this.mpsService.getAll(0, 50).subscribe({
      next: (res) => {
        const openPlans = (res.content || []).filter(p => p.status !== 'CLOSED');
        this.availableMpsPlans.set(openPlans);
        if (openPlans.length > 0 && !this.selectedMpsId()) {
          this.selectedMpsId.set(openPlans[0].id);
        }
      },
      error: () => {},
    });
  }

  executeFromSelectedMps(): void {
    const mpsId = this.selectedMpsId();
    if (!mpsId) return;
    this.isExecutingFromMps.set(true);
    this.runError.set(null);
    this.mrpService.executeFromMps(mpsId).subscribe({
      next: (runs) => {
        this.isExecutingFromMps.set(false);
        if (runs.length > 0) {
          this.runSuccess.set(runs[0]);
        }
        this.loadHistory(0);
      },
      error: (err) => {
        this.isExecutingFromMps.set(false);
        this.runError.set(err.error?.error?.message || err.error?.message || err.message || 'Error al ejecutar MRP desde el plan MPS.');
      },
    });
  }

  exportRunReport(runId: number | undefined, format: 'pdf' | 'xlsx'): void {
    if (!runId) return;
    this.reportExport.download(`/reports/mrp/${runId}/export`, format, `mrp_run_${runId}`);
  }

  private initDates(): void {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    this.todayStr = `${y}-${m}-${d}`;

    // Default target date: 14 days from today
    const future = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const fy = future.getFullYear();
    const fm = String(future.getMonth() + 1).padStart(2, '0');
    const fd = String(future.getDate()).padStart(2, '0');
    const defaultTarget = `${fy}-${fm}-${fd}`;

    this.plannerForm.patchValue({
      targetDate: defaultTarget,
    });
  }

  loadActiveBoms(): void {
    this.loadingBoms.set(true);
    this.bomService.getAll(0, 100).subscribe({
      next: (res) => {
        // Filter boms that are active
        const boms = (res.content || []).filter(b => b.isActive);
        this.activeBoms.set(boms);
        if (boms.length > 0 && !this.plannerForm.get('finishedItemId')?.value) {
          const firstBom = boms[0];
          const itemId = firstBom.finishedItem?.id || firstBom.finishedItemId;
          if (itemId) {
            this.plannerForm.patchValue({ finishedItemId: itemId });
          }
        }
        this.loadingBoms.set(false);
      },
      error: () => {
        this.loadingBoms.set(false);
      },
    });
  }

  loadHistory(page = 0): void {
    this.loadingHistory.set(true);
    this.historyError.set(null);
    this.mrpService.getAll(page, 20).subscribe({
      next: (res) => {
        this.historyPage.set(res);
        this.loadingHistory.set(false);
      },
      error: (err) => {
        this.historyError.set(err.message || 'Error al cargar el historial de corridas MRP.');
        this.loadingHistory.set(false);
      },
    });
  }

  setTab(tab: 'PLANNER' | 'HISTORY'): void {
    this.activeTab.set(tab);
    if (tab === 'HISTORY') {
      this.loadHistory(0);
    }
  }

  simulateRequirements(): void {
    this.plannerForm.markAllAsTouched();
    if (this.plannerForm.invalid) {
      return;
    }

    const val = this.plannerForm.value;
    const request: MrpCalculationRequestDTO = {
      finishedItemId: Number(val.finishedItemId),
      plannedQuantity: Number(val.plannedQuantity),
      targetDate: val.targetDate, // String YYYY-MM-DD
    };

    this.isSimulating.set(true);
    this.simulationError.set(null);
    this.runSuccess.set(null);
    this.runError.set(null);

    this.mrpService.simulate(request).subscribe({
      next: (result) => {
        this.simulationResult.set(result);
        this.isSimulating.set(false);
      },
      error: (err) => {
        this.isSimulating.set(false);
        this.simulationError.set(err.error?.message || err.message || 'Error al simular requerimientos MRP.');
      },
    });
  }

  executeOfficialRun(): void {
    this.plannerForm.markAllAsTouched();
    if (this.plannerForm.invalid) {
      return;
    }

    const val = this.plannerForm.value;
    const request: MrpRunCreateDTO = {
      finishedItemId: Number(val.finishedItemId),
      plannedQuantity: Number(val.plannedQuantity),
      targetDate: val.targetDate,
      notes: val.notes?.trim() || null,
    };

    this.isExecutingRun.set(true);
    this.runError.set(null);

    this.mrpService.createRun(request).subscribe({
      next: (createdRun) => {
        this.isExecutingRun.set(false);
        this.runSuccess.set(createdRun);
        this.simulationResult.set(null); // Reset simulation panel after official run
      },
      error: (err) => {
        this.isExecutingRun.set(false);
        this.runError.set(err.error?.message || err.message || 'Error al ejecutar la corrida oficial MRP.');
      },
    });
  }

  dismissSuccessModal(): void {
    this.runSuccess.set(null);
    this.setTab('HISTORY');
  }

  openRunDetail(run: MrpRunListDTO): void {
    this.loadingRunDetail.set(true);
    this.isDetailModalOpen.set(true);

    this.mrpService.getById(run.id).subscribe({
      next: (fullRun) => {
        this.selectedRunDetail.set(fullRun);
        this.loadingRunDetail.set(false);
      },
      error: () => {
        this.loadingRunDetail.set(false);
      },
    });
  }

  closeDetailModal(): void {
    this.isDetailModalOpen.set(false);
    this.selectedRunDetail.set(null);
    this.actionError.set(null);
  }

  confirmRun(runId: number): void {
    if (!confirm('¿Desea confirmar esta corrida MRP? Esto reservará los insumos en stock comprometido (allocated stock).')) {
      return;
    }
    this.isUpdatingStatus.set(true);
    this.actionError.set(null);
    this.mrpService.confirmRun(runId).subscribe({
      next: (updated) => {
        this.isUpdatingStatus.set(false);
        if (this.selectedRunDetail()?.runId === runId || (this.selectedRunDetail() as any)?.id === runId) {
          this.selectedRunDetail.set(updated);
        }
        const currentPage = this.historyPage()?.pageNumber ?? (this.historyPage() as any)?.number ?? 0;
        this.loadHistory(currentPage);
      },
      error: (err) => {
        this.isUpdatingStatus.set(false);
        this.actionError.set(err.error?.message || err.message || 'Error al confirmar la corrida.');
      },
    });
  }

  cancelRun(runId: number): void {
    if (!confirm('¿Desea cancelar esta corrida MRP? Si estaba confirmada, se liberará el stock reservado.')) {
      return;
    }
    this.isUpdatingStatus.set(true);
    this.actionError.set(null);
    this.mrpService.cancelRun(runId).subscribe({
      next: (updated) => {
        this.isUpdatingStatus.set(false);
        if (this.selectedRunDetail()?.runId === runId || (this.selectedRunDetail() as any)?.id === runId) {
          this.selectedRunDetail.set(updated);
        }
        const currentPage = this.historyPage()?.pageNumber ?? (this.historyPage() as any)?.number ?? 0;
        this.loadHistory(currentPage);
      },
      error: (err) => {
        this.isUpdatingStatus.set(false);
        this.actionError.set(err.error?.message || err.message || 'Error al cancelar la corrida.');
      },
    });
  }

  exportSuggestedPurchasesToCsv(items?: MrpExplosionItemDTO[]): void {
    if (!items || items.length === 0) {
      alert('No hay insumos disponibles para exportar.');
      return;
    }

    const purchaseItems = items.filter(i => (i.netRequirement ?? 0) > 0);
    if (purchaseItems.length === 0) {
      alert('No existen compras sugeridas (Requerimiento Neto = 0 para todos los insumos).');
      return;
    }

    const headers = [
      'Código Insumo',
      'Descripción',
      'Unidad Medida',
      'Cantidad a Comprar',
      'Lead Time (Días)',
      'Fecha Límite Pedido',
      'Proveedor Sugerido',
      'Costo Unitario',
      'Costo Total Estimado',
      'Urgente',
    ];

    const escapeCsv = (val: string | number | boolean | null | undefined): string => {
      if (val === null || val === undefined) return '';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = purchaseItems.map(item => [
      escapeCsv(item.componentCode),
      escapeCsv(item.componentName),
      escapeCsv(item.uom),
      escapeCsv(item.netRequirement),
      escapeCsv(item.leadTimeDays),
      escapeCsv(item.suggestedOrderDate),
      escapeCsv(item.supplier?.name || item.supplier?.code || 'Sin asignar'),
      escapeCsv(item.estimatedUnitCost),
      escapeCsv(item.totalCost),
      escapeCsv(item.isUrgent ? 'SÍ' : 'NO'),
    ]);

    const csvContent = '\uFEFF' + [
      headers.join(','),
      ...rows.map(r => r.join(',')),
    ].join('\r\n');

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const fileName = `compras_sugeridas_MRP_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}.csv`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  @HostListener('keydown.escape')
  onEscape(): void {
    if (this.isDetailModalOpen()) {
      this.closeDetailModal();
    } else if (this.runSuccess()) {
      this.dismissSuccessModal();
    }
  }

  protected generatePurchaseOrdersFromRun(runId: number): void {
    this.isUpdatingStatus.set(true);
    this.actionError.set(null);
    this.actionSuccess.set(null);
    this.poService.generateFromMrp(runId).subscribe({
      next: (created) => {
        this.isUpdatingStatus.set(false);
        this.actionSuccess.set(`Se generaron ${created.length} órdenes de compra sugeridas.`);
      },
      error: (err) => {
        this.isUpdatingStatus.set(false);
        this.actionError.set(err.error?.error?.message || err.error?.message || 'Error al generar órdenes de compra.');
      },
    });
  }

  protected generateWorkOrdersFromRun(runId: number): void {
    this.isUpdatingStatus.set(true);
    this.actionError.set(null);
    this.actionSuccess.set(null);
    this.woService.generateFromMrp(runId).subscribe({
      next: (created) => {
        this.isUpdatingStatus.set(false);
        this.actionSuccess.set(`Se generaron ${created.length} órdenes de fabricación sugeridas.`);
      },
      error: (err) => {
        this.isUpdatingStatus.set(false);
        this.actionError.set(err.error?.error?.message || err.error?.message || 'Error al generar órdenes de fabricación.');
      },
    });
  }

  protected goToRoute(path: string): void {
    this.closeDetailModal();
    this.router.navigateByUrl(path);
  }
}

