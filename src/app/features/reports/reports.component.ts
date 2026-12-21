import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  DynamicEntityDef,
  DynamicReportMetadata,
  DynamicReportRequest,
  ReportColumnOption,
  ReportPreviewResponse,
  ReportsService,
  StaticReportType,
  VoiceReportResolution,
} from '../../core/services/reports.service';
import { ReportsChartComponent } from './reports-chart.component';
import { ToastService } from '../../shared/toast/toast.service';
import { AuthService } from '../../auth/auth.service';
import { finalize } from 'rxjs';

interface StatusOption {
  value: string;
  label: string;
}

interface StaticReportCard {
  type: StaticReportType;
  title: string;
  description: string;
  badge: string;
  adminOrPlannerOnly?: boolean;
  statuses: StatusOption[];
}

const ORDER_STATUS_OPTIONS: StatusOption[] = [
  { value: 'ALL', label: 'Todos los estados' },
  { value: 'REQUESTED', label: 'Solicitado' },
  { value: 'ACCEPTED', label: 'Aceptado' },
  { value: 'PLANNED', label: 'Planificado' },
  { value: 'IN_PRODUCTION', label: 'En producción' },
  { value: 'READY', label: 'Listo para entrega' },
  { value: 'IN_DELIVERY', label: 'En entrega' },
  { value: 'DELIVERED', label: 'Entregado' },
  { value: 'COMPLETED', label: 'Completado' },
  { value: 'DISPUTED', label: 'Incidencia abierta' },
  { value: 'EXCHANGED', label: 'Cambiado' },
  { value: 'REFUNDED', label: 'Reembolsado' },
  { value: 'CANCELLED', label: 'Cancelado' },
];

const STATUS_LABEL_MAP: Record<string, string> = {
  REQUESTED: 'Solicitado',
  ACCEPTED: 'Aceptado',
  PLANNED: 'Planificado',
  IN_PRODUCTION: 'En producción',
  READY: 'Listo para entrega',
  IN_DELIVERY: 'En entrega',
  DELIVERED: 'Entregado',
  COMPLETED: 'Completado',
  DISPUTED: 'Incidencia abierta',
  EXCHANGE_REQUESTED: 'Cambio solicitado',
  EXCHANGED: 'Cambiado',
  REFUNDED: 'Reembolsado',
  CANCELLED: 'Cancelado',
  OPTIMAL: 'Óptimo',
  LOW_STOCK: 'Stock bajo',
  OUT_OF_STOCK: 'Agotado',
  PURCHASE_RECEIPT: 'Ingreso por compra',
  PRODUCTION_OUTPUT: 'Ingreso por producción',
  PRODUCTION_CONSUMPTION: 'Consumo producción',
  TRANSFER_IN: 'Transferencia entrada',
  TRANSFER_OUT: 'Transferencia salida',
  INVENTORY_ADJUSTMENT_POSITIVE: 'Ajuste positivo',
  INVENTORY_ADJUSTMENT_NEGATIVE: 'Ajuste negativo',
  SCRAP_DISPOSAL: 'Merma / baja',
  SUGGESTED: 'Sugerida',
  APPROVED: 'Aprobada',
  ORDERED: 'Emitida',
  PARTIALLY_RECEIVED: 'Recibida parcial',
  RECEIVED: 'Recibida',
  RELEASED: 'Autorizada',
  IN_PROGRESS: 'En ejecución',
  ACTIVE: 'Activo',
  INACTIVE: 'Inactivo',
  QUARANTINE: 'Cuarentena',
  EXPIRED: 'Vencido',
  EXHAUSTED: 'Agotado',
  DEPLETED: 'Agotado',
};

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, ReportsChartComponent],
  templateUrl: './reports.component.html',
})
export class ReportsComponent implements OnInit, OnDestroy {
  private readonly reportsService = inject(ReportsService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  private speechRecognition: any = null;

  // Voice Report state
  protected readonly voicePanelOpen = signal(false);
  protected readonly voiceSupported = signal(false);
  protected readonly voiceListening = signal(false);
  protected readonly voiceProcessing = signal(false);
  protected readonly voiceTranscript = signal('');
  protected readonly voiceError = signal<string | null>(null);
  protected readonly voiceReadAloud = signal(true);
  protected readonly voiceSpeaking = signal(false);
  protected readonly voiceLastResult = signal<VoiceReportResolution | null>(null);

  protected readonly voiceExamples: string[] = [
    'Muéstrame ventas de los últimos 30 días',
    'Exportar inventario en PDF',
    'Descargar órdenes de compra en Excel',
    'Lotes por vencer',
  ];

  protected readonly activeTab = signal<'STATIC' | 'DYNAMIC'>('STATIC');
  protected readonly loading = signal(false);
  protected readonly exporting = signal<'pdf' | 'xlsx' | null>(null);
  protected readonly preview = signal<ReportPreviewResponse | null>(null);
  protected readonly chartTypeOverride = signal<'bar' | 'line' | 'doughnut'>('bar');
  protected readonly errorMsg = signal<string | null>(null);

  protected readonly rowLimitOptions: { value: number | null; label: string }[] = [
    { value: 100, label: '100 registros' },
    { value: 1000, label: '1000 registros' },
    { value: null, label: 'Todos' },
  ];

  protected readonly canViewProfitability = computed(() => {
    const roles = this.auth.currentUser()?.roles || [];
    return roles.includes('ROLE_ADMIN') || roles.includes('ROLE_PLANNER');
  });

  private readonly allStaticCatalog: StaticReportCard[] = [
    {
      type: 'SALES_ORDERS',
      title: 'Ventas y Pedidos',
      description: 'Montos comerciales, pagos, facturación, ticket promedio y entregas a tiempo.',
      badge: 'Comercial',
      statuses: ORDER_STATUS_OPTIONS,
    },
    {
      type: 'PRODUCT_PROFITABILITY',
      title: 'Rentabilidad por Producto',
      description: 'Unidades vendidas, ingresos, costo estándar y margen bruto por artículo.',
      badge: 'Finanzas',
      adminOrPlannerOnly: true,
      statuses: [{ value: 'ALL', label: 'Todos los vendidos' }],
    },
    {
      type: 'INVENTORY_VALUATION',
      title: 'Stock y Valorización de Inventario',
      description: 'Existencias físicas, disponibles, costo unitario y valorización por almacén.',
      badge: 'Inventario',
      statuses: [
        { value: 'ALL', label: 'Todos' },
        { value: 'OPTIMAL', label: 'Óptimo' },
        { value: 'LOW_STOCK', label: 'Stock bajo' },
        { value: 'OUT_OF_STOCK', label: 'Agotado' },
      ],
    },
    {
      type: 'KARDEX_MOVEMENTS',
      title: 'Movimientos de Kardex',
      description: 'Comparativa de entradas vs. salidas y trazabilidad cronológica completa.',
      badge: 'Almacén',
      statuses: [
        { value: 'ALL', label: 'Todos' },
        { value: 'PURCHASE_RECEIPT', label: 'Ingreso por compra' },
        { value: 'PRODUCTION_OUTPUT', label: 'Ingreso por producción' },
        { value: 'PRODUCTION_CONSUMPTION', label: 'Consumo producción' },
        { value: 'TRANSFER_IN', label: 'Transferencia entrada' },
        { value: 'TRANSFER_OUT', label: 'Transferencia salida' },
        { value: 'INVENTORY_ADJUSTMENT_POSITIVE', label: 'Ajuste positivo' },
        { value: 'INVENTORY_ADJUSTMENT_NEGATIVE', label: 'Ajuste negativo' },
      ],
    },
    {
      type: 'PURCHASE_ORDERS',
      title: 'Órdenes de Compra',
      description: 'Abastecimiento por proveedor, costos comprometidos y % de recepción.',
      badge: 'Compras',
      statuses: [
        { value: 'ALL', label: 'Todos' },
        { value: 'SUGGESTED', label: 'Sugerida' },
        { value: 'APPROVED', label: 'Aprobada' },
        { value: 'ORDERED', label: 'Emitida' },
        { value: 'PARTIALLY_RECEIVED', label: 'Recibida parcial' },
        { value: 'RECEIVED', label: 'Recibida' },
        { value: 'CANCELLED', label: 'Cancelada' },
      ],
    },
    {
      type: 'WORK_ORDERS',
      title: 'Órdenes de Fabricación',
      description: 'Producción planificada vs. ejecutada y % de avance en planta.',
      badge: 'Producción',
      statuses: [
        { value: 'ALL', label: 'Todos' },
        { value: 'SUGGESTED', label: 'Sugerida' },
        { value: 'RELEASED', label: 'Autorizada' },
        { value: 'IN_PROGRESS', label: 'En ejecución' },
        { value: 'COMPLETED', label: 'Completada' },
        { value: 'CANCELLED', label: 'Cancelada' },
      ],
    },
    {
      type: 'BATCHES_EXPIRATION',
      title: 'Lotes y Vencimientos',
      description: 'Vigencia de lotes, alertas ≤ 30 días y valor monetario en riesgo.',
      badge: 'Calidad',
      statuses: [
        { value: 'ALL', label: 'Todos' },
        { value: 'ACTIVE', label: 'Activo' },
        { value: 'QUARANTINE', label: 'Cuarentena' },
        { value: 'EXPIRED', label: 'Vencido' },
        { value: 'EXHAUSTED', label: 'Agotado' },
      ],
    },
  ];

  protected readonly staticCatalog = computed(() =>
    this.allStaticCatalog.filter(c => !c.adminOrPlannerOnly || this.canViewProfitability())
  );

  // Static tab state
  protected readonly selectedStaticType = signal<StaticReportType>('SALES_ORDERS');
  protected readonly staticDateFrom = signal<string>('');
  protected readonly staticDateTo = signal<string>('');
  protected readonly staticStatus = signal<string>('ALL');
  protected readonly staticRowLimit = signal<number | null>(100);
  protected readonly staticAvailableCols = signal<ReportColumnOption[]>([]);
  protected readonly staticSelectedCols = signal<string[]>([]);

  protected readonly activeStaticCard = computed(() =>
    this.staticCatalog().find(c => c.type === this.selectedStaticType()) || this.staticCatalog()[0]
  );

  // Dynamic tab state
  protected readonly metadata = signal<DynamicReportMetadata | null>(null);
  protected readonly dynEntity = signal<string>('CUSTOMER_ORDERS');
  protected readonly dynColumns = signal<string[]>([]);
  protected readonly dynDateFrom = signal<string>('');
  protected readonly dynDateTo = signal<string>('');
  protected readonly dynGroupBy = signal<string>('MONTH');
  protected readonly dynStatus = signal<string>('ALL');
  protected readonly dynSearch = signal<string>('');
  protected readonly dynRowLimit = signal<number | null>(100);

  protected readonly activeEntityDef = computed<DynamicEntityDef | null>(() => {
    const meta = this.metadata();
    if (!meta) return null;
    return meta.entities.find(e => e.key === this.dynEntity()) || meta.entities[0] || null;
  });

  protected readonly filterEntries = computed(() => {
    const p = this.preview();
    if (!p?.appliedFilters) return [];
    return Object.entries(p.appliedFilters);
  });

  ngOnInit(): void {
    const win = window as any;
    this.voiceSupported.set(Boolean(win?.SpeechRecognition || win?.webkitSpeechRecognition));
    this.loadDynamicMetadata();
    this.runStaticReport(false);
  }

  ngOnDestroy(): void {
    this.stopVoiceListening();
    this.stopSpeaking();
  }

  protected toggleVoicePanel(): void {
    const next = !this.voicePanelOpen();
    this.voicePanelOpen.set(next);
    this.voiceError.set(null);
    if (!next) {
      this.stopVoiceListening();
      this.stopSpeaking();
    }
  }

  protected toggleVoiceListening(): void {
    if (this.voiceListening()) {
      this.stopVoiceListening();
      return;
    }

    const win = window as any;
    const SpeechRec = win?.SpeechRecognition || win?.webkitSpeechRecognition;
    if (!SpeechRec) {
      this.voiceSupported.set(false);
      this.voiceError.set('El reconocimiento de voz en vivo requiere Chrome o Edge. Puedes escribir o seleccionar un ejemplo abajo.');
      return;
    }

    this.stopSpeaking();
    this.voiceError.set(null);
    this.voiceTranscript.set('');

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'es-BO';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        this.voiceListening.set(true);
      };

      recognition.onresult = (event: any) => {
        let finalText = '';
        let interimText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalText += piece;
          } else {
            interimText += piece;
          }
        }
        const combined = (finalText || interimText).trim();
        if (combined) {
          this.voiceTranscript.set(combined);
        }
        if (finalText.trim()) {
          this.stopVoiceListening();
          this.executeVoiceCommand(finalText.trim());
        }
      };

      recognition.onerror = (event: any) => {
        this.voiceListening.set(false);
        const errCode = event?.error || '';
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          this.voiceError.set('Permiso de micrófono denegado. Habilítalo en el navegador o usa el cuadro de comando manual.');
        } else if (errCode === 'audio-capture') {
          this.voiceError.set('No se detectó un micrófono disponible. Puedes escribir el comando o probar los ejemplos rápidos.');
        } else if (errCode === 'no-speech') {
          this.voiceError.set('No se detectó voz. Intenta hablar más cerca del micrófono o escribe el comando.');
        } else if (errCode !== 'aborted') {
          this.voiceError.set('No se pudo completar la captura de voz. Usa el cuadro de texto como alternativa.');
        }
      };

      recognition.onend = () => {
        this.voiceListening.set(false);
        this.speechRecognition = null;
      };

      this.speechRecognition = recognition;
      recognition.start();
    } catch {
      this.voiceListening.set(false);
      this.voiceError.set('No fue posible iniciar el micrófono en este navegador. Usa el cuadro de comando manual.');
    }
  }

  protected stopVoiceListening(): void {
    if (this.speechRecognition) {
      try {
        this.speechRecognition.stop();
      } catch {}
      this.speechRecognition = null;
    }
    this.voiceListening.set(false);
  }

  protected runVoiceExample(example: string): void {
    this.voiceTranscript.set(example);
    this.executeVoiceCommand(example);
  }

  protected onVoiceInputEnter(event: Event): void {
    event.preventDefault();
    this.executeVoiceCommand();
  }

  protected executeVoiceCommand(rawText?: string): void {
    const transcript = (rawText ?? this.voiceTranscript()).trim();
    if (!transcript) {
      this.voiceError.set('Escribe o dicta un comando antes de ejecutar.');
      return;
    }
    if (this.voiceProcessing()) return;

    this.voiceTranscript.set(transcript);
    this.voiceError.set(null);
    this.voiceProcessing.set(true);
    this.stopVoiceListening();

    this.reportsService
      .executeVoiceCommand(transcript)
      .pipe(finalize(() => this.voiceProcessing.set(false)))
      .subscribe({
        next: res => {
          this.voiceLastResult.set(res);
          this.activeTab.set('STATIC');
          this.selectedStaticType.set(res.reportType);
          this.staticDateFrom.set(res.dateFrom || '');
          this.staticDateTo.set(res.dateTo || '');
          this.staticStatus.set('ALL');
          this.staticRowLimit.set(res.rowLimit ?? null);

          if (res.preview) {
            this.preview.set(res.preview);
            this.chartTypeOverride.set(res.preview.chart?.defaultType || 'bar');
            this.staticAvailableCols.set(res.preview.availableColumns || []);
            this.staticSelectedCols.set(
              res.preview.selectedColumns && res.preview.selectedColumns.length > 0
                ? res.preview.selectedColumns
                : (res.preview.availableColumns || []).map(c => c.key)
            );
          }

          if (this.voiceReadAloud() && res.spokenSummary) {
            this.speakSummary(res.spokenSummary);
          }

          this.toast.success(`Reporte por voz: ${res.reportLabel}`);

          if (res.action === 'EXPORT_PDF') {
            this.exportCurrent('pdf');
          } else if (res.action === 'EXPORT_XLSX') {
            this.exportCurrent('xlsx');
          }
        },
        error: err => {
          const msg = err?.error?.error?.message || err?.error?.message || 'No se pudo procesar el comando de voz.';
          this.voiceError.set(msg);
          this.toast.error(msg);
        },
      });
  }

  protected toggleReadAloud(): void {
    const next = !this.voiceReadAloud();
    this.voiceReadAloud.set(next);
    if (!next) {
      this.stopSpeaking();
    }
  }

  protected speakSummary(text: string): void {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    if (!synth || !text) return;
    try {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-BO';
      utterance.rate = 1.02;
      utterance.onstart = () => this.voiceSpeaking.set(true);
      utterance.onend = () => this.voiceSpeaking.set(false);
      utterance.onerror = () => this.voiceSpeaking.set(false);
      synth.speak(utterance);
    } catch {
      this.voiceSpeaking.set(false);
    }
  }

  protected stopSpeaking(): void {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    if (synth) {
      try {
        synth.cancel();
      } catch {}
    }
    this.voiceSpeaking.set(false);
  }

  protected translateStatusOption(st: string): string {
    return STATUS_LABEL_MAP[st] || st;
  }

  protected switchTab(tab: 'STATIC' | 'DYNAMIC'): void {
    this.activeTab.set(tab);
    this.errorMsg.set(null);
    if (tab === 'DYNAMIC' && this.dynColumns().length === 0) {
      this.applyDefaultDynColumns();
    }
    if (tab === 'DYNAMIC') {
      this.runDynamicReport();
    } else {
      this.runStaticReport(false);
    }
  }

  protected selectStaticCard(type: StaticReportType): void {
    this.selectedStaticType.set(type);
    this.staticStatus.set('ALL');
    this.staticAvailableCols.set([]);
    this.staticSelectedCols.set([]);
    this.runStaticReport(false);
  }

  protected toggleStaticColumn(colKey: string): void {
    const cur = this.staticSelectedCols();
    if (cur.includes(colKey)) {
      if (cur.length <= 1) {
        this.toast.warning('Debes mantener al menos una columna visible.');
        return;
      }
      this.staticSelectedCols.set(cur.filter(k => k !== colKey));
    } else {
      const order = this.staticAvailableCols().map(c => c.key);
      const next = [...cur, colKey].sort((a, b) => order.indexOf(a) - order.indexOf(b));
      this.staticSelectedCols.set(next);
    }
    this.runStaticReport(true);
  }

  protected selectAllStaticColumns(): void {
    this.staticSelectedCols.set(this.staticAvailableCols().map(c => c.key));
    this.runStaticReport(true);
  }

  protected selectEssentialStaticColumns(): void {
    const ess = this.staticAvailableCols().filter(c => c.essential).map(c => c.key);
    if (ess.length > 0) {
      this.staticSelectedCols.set(ess);
      this.runStaticReport(true);
    }
  }

  protected onStaticLimitChange(val: any): void {
    const parsed = val === null || val === '' || val === 'null' ? null : Number(val);
    this.staticRowLimit.set(Number.isFinite(parsed as number) ? (parsed as number) : null);
    this.runStaticReport(true);
  }

  protected onDynLimitChange(val: any): void {
    const parsed = val === null || val === '' || val === 'null' ? null : Number(val);
    this.dynRowLimit.set(Number.isFinite(parsed as number) ? (parsed as number) : null);
  }

  protected runStaticReport(keepSelection = true): void {
    this.loading.set(true);
    this.errorMsg.set(null);
    const colsToSend = keepSelection && this.staticSelectedCols().length > 0
      ? this.staticSelectedCols()
      : null;

    this.reportsService
      .previewStatic(this.selectedStaticType(), {
        dateFrom: this.staticDateFrom() || null,
        dateTo: this.staticDateTo() || null,
        status: this.staticStatus(),
        selectedColumns: colsToSend,
        rowLimit: this.staticRowLimit(),
      })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: data => {
          this.preview.set(data);
          this.chartTypeOverride.set(data.chart?.defaultType || 'bar');
          if (data.availableColumns && data.availableColumns.length > 0) {
            this.staticAvailableCols.set(data.availableColumns);
          }
          if (!keepSelection || this.staticSelectedCols().length === 0) {
            this.staticSelectedCols.set(
              data.selectedColumns && data.selectedColumns.length > 0
                ? data.selectedColumns
                : (data.availableColumns || []).map(c => c.key)
            );
          }
        },
        error: err => {
          this.errorMsg.set(err?.error?.error?.message || err?.error?.message || 'No se pudo generar el reporte.');
        },
      });
  }

  protected onDynEntityChange(entityKey: string): void {
    this.dynEntity.set(entityKey);
    this.dynStatus.set('ALL');
    this.applyDefaultDynColumns();
    const def = this.activeEntityDef();
    if (def && !def.supportedGroupBy.includes(this.dynGroupBy())) {
      this.dynGroupBy.set(def.supportedGroupBy[def.supportedGroupBy.length - 1] || 'STATUS');
    }
  }

  protected toggleDynColumn(colKey: string): void {
    const current = this.dynColumns();
    if (current.includes(colKey)) {
      if (current.length <= 1) {
        this.toast.warning('Debes mantener al menos una columna seleccionada.');
        return;
      }
      this.dynColumns.set(current.filter(k => k !== colKey));
    } else {
      this.dynColumns.set([...current, colKey]);
    }
  }

  protected selectAllDynColumns(): void {
    const def = this.activeEntityDef();
    if (!def) return;
    this.dynColumns.set(def.columns.map(c => c.key));
  }

  protected selectEssentialDynColumns(): void {
    this.applyDefaultDynColumns();
  }

  protected runDynamicReport(): void {
    const payload = this.buildDynamicPayload();
    this.loading.set(true);
    this.errorMsg.set(null);
    this.reportsService
      .previewDynamic(payload)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: data => {
          this.preview.set(data);
          this.chartTypeOverride.set(data.chart?.defaultType || 'bar');
        },
        error: err => {
          this.errorMsg.set(err?.error?.error?.message || err?.error?.message || 'No se pudo ejecutar el reporte dinámico.');
        },
      });
  }

  protected exportCurrent(format: 'pdf' | 'xlsx'): void {
    this.exporting.set(format);
    const ext = format === 'xlsx' ? 'xlsx' : 'pdf';
    if (this.activeTab() === 'STATIC') {
      const type = this.selectedStaticType();
      this.reportsService
        .exportStatic(
          type,
          {
            dateFrom: this.staticDateFrom() || null,
            dateTo: this.staticDateTo() || null,
            status: this.staticStatus(),
            selectedColumns: this.staticSelectedCols().length > 0 ? this.staticSelectedCols() : null,
            rowLimit: this.staticRowLimit(),
          },
          format
        )
        .pipe(finalize(() => this.exporting.set(null)))
        .subscribe({
          next: blob => {
            this.reportsService.triggerDownload(blob, `reporte_${type.toLowerCase()}.${ext}`);
            this.toast.success(`Reporte exportado en ${ext.toUpperCase()} correctamente.`);
          },
          error: () => this.toast.error(`Error al exportar el reporte en ${ext.toUpperCase()}.`),
        });
    } else {
      const payload = this.buildDynamicPayload();
      this.reportsService
        .exportDynamic(payload, format)
        .pipe(finalize(() => this.exporting.set(null)))
        .subscribe({
          next: blob => {
            this.reportsService.triggerDownload(blob, `reporte_dinamico_${payload.entity.toLowerCase()}.${ext}`);
            this.toast.success(`Reporte dinámico exportado en ${ext.toUpperCase()}.`);
          },
          error: () => this.toast.error(`Error al exportar reporte dinámico en ${ext.toUpperCase()}.`),
        });
    }
  }

  protected isNumericCol(index: number): boolean {
    const p = this.preview();
    return Boolean(p?.numericColumns && p.numericColumns[index]);
  }

  protected kpiToneClass(tone: string): string {
    switch (tone) {
      case 'success':
        return 'text-emerald-700 dark:text-emerald-400';
      case 'warning':
        return 'text-amber-700 dark:text-amber-400';
      case 'danger':
        return 'text-rose-700 dark:text-rose-400';
      case 'info':
        return 'text-sky-700 dark:text-sky-400';
      default:
        return 'text-slate-900 dark:text-white';
    }
  }

  private loadDynamicMetadata(): void {
    this.reportsService.getDynamicMetadata().subscribe({
      next: meta => {
        this.metadata.set(meta);
        this.applyDefaultDynColumns();
      },
      error: () => {},
    });
  }

  private applyDefaultDynColumns(): void {
    const def = this.activeEntityDef();
    if (!def) return;
    this.dynColumns.set(def.columns.filter(c => c.defaultSelected).map(c => c.key));
  }

  private buildDynamicPayload(): DynamicReportRequest {
    return {
      entity: this.dynEntity(),
      columns: this.dynColumns(),
      selectedColumns: this.dynColumns(),
      dateFrom: this.dynDateFrom() || null,
      dateTo: this.dynDateTo() || null,
      groupBy: this.dynGroupBy(),
      status: this.dynStatus() !== 'ALL' ? this.dynStatus() : null,
      search: this.dynSearch().trim() || null,
      rowLimit: this.dynRowLimit(),
    };
  }
}
