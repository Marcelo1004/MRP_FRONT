import { Component, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import {
  BiRange,
  KPI_CARD_CATALOG,
  KpiMode,
  KpiPreferencesService,
} from '../../core/services/kpi-preferences.service';
import { PlanEntitlementService } from '../../core/services/plan-entitlement.service';
import { BiOverview } from '../../models/analytics.models';
import { KpiCardsGridComponent } from '../../shared/kpi-cards-grid/kpi-cards-grid.component';

interface QuickShortcut {
  label: string;
  description: string;
  route: string;
  module: string;
  requiredFeature?: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, KpiCardsGridComponent],
  template: `
    <div class="space-y-6 page-enter">
      <!-- Encabezado Ejecutivo -->
      <div class="glass-card p-5 sm:p-6">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-1.5">
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                {{ auth.currentStore()?.organizationName || 'Empresa Activa' }}
              </span>
              @if (lastUpdatedLabel()) {
                <span class="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Actualizado {{ lastUpdatedLabel() }}
                </span>
              }
            </div>
            <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Panel Operativo
            </h1>
            <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Resumen de inventarios, abastecimiento, producción y demanda comercial de tu organización.
            </p>
          </div>

          <!-- Controles Estático / Dinámico -->
          <div data-tour="dashboard-kpis" class="flex flex-wrap items-center gap-2 shrink-0">
            <div class="glass-segmented">
              <button
                type="button"
                (click)="setMode('STATIC')"
                [class.glass-segment-active]="kpiPrefs.kpiMode() === 'STATIC'"
                class="glass-segment px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap">
                Estático
              </button>
              <button
                type="button"
                (click)="setMode('DYNAMIC')"
                [class.glass-segment-active]="kpiPrefs.kpiMode() === 'DYNAMIC'"
                class="glass-segment px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap">
                Dinámico
              </button>
            </div>

            @if (kpiPrefs.kpiMode() === 'DYNAMIC') {
              <button
                type="button"
                (click)="showCustomizer.set(!showCustomizer())"
                class="lg-btn-secondary px-3 py-2 text-xs whitespace-nowrap">
                {{ showCustomizer() ? 'Ocultar configuración' : 'Configurar KPIs' }}
              </button>
            }

            <button
              type="button"
              (click)="loadData()"
              [disabled]="loading()"
              class="lg-btn-primary px-3.5 py-2 text-xs whitespace-nowrap">
              <svg class="w-3.5 h-3.5" [class.animate-spin]="loading()" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              <span>Actualizar</span>
            </button>
          </div>
        </div>

        <!-- Barra de personalización en Modo Dinámico -->
        @if (kpiPrefs.kpiMode() === 'DYNAMIC') {
          <div class="mt-4 pt-4 border-t border-slate-200/50 dark:border-slate-700/50 flex flex-wrap items-center justify-between gap-3">
            <div class="glass-segmented flex-wrap">
              @for (opt of ranges; track opt.id) {
                <button
                  type="button"
                  (click)="changeRange(opt.id)"
                  [class.glass-segment-active]="kpiPrefs.range() === opt.id"
                  class="glass-segment px-2.5 py-1 text-xs whitespace-nowrap">
                  {{ opt.label }}
                </button>
              }
            </div>

            <label class="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                [checked]="kpiPrefs.settings().autoRefresh"
                (change)="toggleAutoRefresh($event)"
                class="rounded border-slate-300 text-sky-600 focus:ring-sky-500" />
              <span>Auto-actualizar cada 60s</span>
            </label>
          </div>

          @if (showCustomizer()) {
            <div class="mt-3 p-4 glass-subcard space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Tarjetas KPI visibles (preferencia guardada por usuario)
                  </span>
                  <span class="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                    {{ kpiPrefs.effectiveVisibleKpis().length }} de {{ catalog.length }} activas
                  </span>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    (click)="kpiPrefs.selectAllKpis()"
                    class="lg-btn-secondary px-2.5 py-1 text-[11px]">
                    Mostrar todos
                  </button>
                  <button
                    type="button"
                    (click)="kpiPrefs.selectEssentialKpis()"
                    class="lg-btn-secondary px-2.5 py-1 text-[11px]">
                    Solo esenciales
                  </button>
                </div>
              </div>
              <div class="flex flex-wrap gap-2">
                @for (item of catalog; track item.id) {
                  <button
                    type="button"
                    (click)="kpiPrefs.toggleKpiVisibility(item.id)"
                    class="px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap"
                    [style.background-color]="kpiPrefs.isKpiVisible(item.id) ? '#0284c7' : 'var(--lg-subcard-bg)'"
                    [style.color]="kpiPrefs.isKpiVisible(item.id) ? '#ffffff' : 'var(--lg-input-text)'"
                    [style.border-color]="kpiPrefs.isKpiVisible(item.id) ? '#0ea5e9' : 'var(--lg-subcard-border)'">
                    {{ item.label }}
                  </button>
                }
              </div>
            </div>
          }
        }
      </div>

      <!-- KPIs -->
      @if (loading()) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (i of [1, 2, 3, 4, 5, 6]; track i) {
            <div class="h-28 skeleton-box"></div>
          }
        </div>
      } @else if (overview(); as data) {
        <app-kpi-cards-grid [overview]="data" />
      } @else {
        <div class="glass-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-sm font-bold text-slate-800 dark:text-slate-100">Resumen Analítico</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {{ unavailableReason() || 'Los indicadores BI consolidados están disponibles en planes con módulo de Analítica y permiso REPORTS.' }}
            </p>
          </div>
          @if (auth.canRead('ORGANIZATION')) {
            <a routerLink="/organization" class="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-600 text-white text-xs font-semibold self-start sm:self-auto">
              Ver plan de organización
            </a>
          }
        </div>
      }

      <!-- Accesos Rápidos por Rol -->
      <div class="glass-card p-5 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-sm font-bold text-slate-900 dark:text-slate-100">Accesos Operativos</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">Módulos habilitados según tus permisos vigentes</p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          @for (sc of visibleShortcuts(); track sc.route) {
            <a
              [routerLink]="sc.route"
              class="glass-subcard p-4 flex flex-col justify-between gap-2 group border border-slate-200/80 dark:border-white/10 hover:border-sky-500/50 dark:hover:border-sky-400/50">
              <div>
                <div class="text-sm font-semibold text-slate-900 dark:text-[#f8fafc] group-hover:text-sky-700 dark:group-hover:text-sky-300 transition-colors">
                  {{ sc.label }}
                </div>
                <p class="text-xs text-slate-600 dark:text-[#94a3b8] mt-1 leading-relaxed">
                  {{ sc.description }}
                </p>
              </div>
              <span class="text-xs font-semibold text-sky-700 dark:text-sky-400">Abrir módulo →</span>
            </a>
          }
        </div>
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit, OnDestroy {
  protected readonly auth = inject(AuthService);
  private readonly analyticsService = inject(AnalyticsService);
  private readonly entitlements = inject(PlanEntitlementService);
  protected readonly kpiPrefs = inject(KpiPreferencesService);

  readonly catalog = KPI_CARD_CATALOG;
  readonly ranges: { id: BiRange; label: string }[] = [
    { id: '7d', label: '7 días' },
    { id: '30d', label: '30 días' },
    { id: '90d', label: '90 días' },
    { id: 'all', label: 'Todo' },
  ];

  readonly showCustomizer = signal(false);
  readonly loading = signal(true);
  readonly overview = signal<BiOverview | null>(null);
  readonly unavailableReason = signal<string | null>(null);
  readonly lastUpdatedLabel = signal<string>('');

  private autoRefreshTimer: ReturnType<typeof setInterval> | null = null;

  private readonly shortcuts: QuickShortcut[] = [
    { label: 'Artículos', description: 'Catálogo maestro de insumos, subensambles y productos.', route: '/items', module: 'ITEMS' },
    { label: 'Inventario y Kardex', description: 'Stock por almacén, alertas mínimas y movimientos.', route: '/inventory', module: 'INVENTORY' },
    { label: 'Plan MRP', description: 'Explosión multinivel de materiales y necesidades netas.', route: '/mrp', module: 'MRP' },
    { label: 'Pedidos de Clientes', description: 'Seguimiento comercial desde solicitud hasta entrega.', route: '/customer-orders', module: 'CUSTOMER_ORDERS' },
    { label: 'Órdenes de Compra', description: 'Requerimientos de compra y recepción con lotes.', route: '/purchase-orders', module: 'PURCHASE_ORDERS' },
    { label: 'Órdenes de Fabricación', description: 'Control de consumo de materiales y cierre en planta.', route: '/work-orders', module: 'WORK_ORDERS' },
    { label: 'Lotes de Inventario', description: 'Trazabilidad de lotes, cuarentena y vencimientos.', route: '/batches', module: 'BATCHES' },
    { label: 'Analítica e IA', description: 'Tableros BI, consultas QBE y asistente analítico.', route: '/analytics', module: 'REPORTS', requiredFeature: 'REPORTS' },
  ];

  readonly visibleShortcuts = computed(() =>
    this.shortcuts.filter(s => {
      if (!this.auth.canRead(s.module)) return false;
      if (s.requiredFeature && !this.entitlements.hasFeature(s.requiredFeature)) return false;
      return true;
    })
  );

  constructor() {
    effect(() => {
      const enabled = this.kpiPrefs.autoRefresh();
      const sec = this.kpiPrefs.settings().refreshIntervalSec;
      this.clearTimer();
      if (enabled) {
        this.autoRefreshTimer = setInterval(() => this.loadData(), sec * 1000);
      }
    });
  }

  ngOnInit(): void {
    this.loadData();
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  rangeLabel(): string {
    const found = this.ranges.find(r => r.id === this.kpiPrefs.range());
    return found ? found.label : '30 días';
  }

  getBomCoveragePercent(prod: any): number {
    const total = prod?.totalFinishedGoods || 0;
    if (total <= 0) return 0;
    return Math.round(((prod?.finishedGoodsWithBom || 0) / total) * 100);
  }

  setMode(mode: KpiMode): void {
    this.kpiPrefs.setMode(mode);
    if (mode === 'STATIC') {
      this.showCustomizer.set(false);
    }
    this.loadData();
  }

  changeRange(range: BiRange): void {
    if (this.kpiPrefs.range() === range) return;
    this.kpiPrefs.setRange(range);
    this.loadData();
  }

  toggleAutoRefresh(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.kpiPrefs.setAutoRefresh(checked);
  }

  loadData(): void {
    if (!this.auth.canRead('REPORTS') || !this.entitlements.hasFeature('REPORTS')) {
      this.overview.set(null);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.unavailableReason.set(null);
    const activeRange = this.kpiPrefs.kpiMode() === 'STATIC' ? '30d' : this.kpiPrefs.range();

    this.analyticsService.getOverview(activeRange).subscribe({
      next: data => {
        this.overview.set(data);
        this.loading.set(false);
        this.lastUpdatedLabel.set(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      },
      error: err => {
        this.overview.set(null);
        this.loading.set(false);
        this.unavailableReason.set(err?.error?.error?.message || err?.error?.message || null);
      },
    });
  }

  private clearTimer(): void {
    if (this.autoRefreshTimer !== null) {
      clearInterval(this.autoRefreshTimer);
      this.autoRefreshTimer = null;
    }
  }
}
