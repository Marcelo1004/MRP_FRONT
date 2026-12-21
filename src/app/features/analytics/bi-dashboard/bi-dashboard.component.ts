import { Component, OnDestroy, OnInit, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AnalyticsService } from '../../../core/services/analytics.service';
import {
  BiRange,
  KPI_CARD_CATALOG,
  KpiMode,
  KpiPreferencesService,
} from '../../../core/services/kpi-preferences.service';
import { BiOverview } from '../../../models/analytics.models';
import { KpiCardsGridComponent } from '../../../shared/kpi-cards-grid/kpi-cards-grid.component';

@Component({
  selector: 'app-bi-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, KpiCardsGridComponent],
  template: `
    <div class="space-y-6">
      <!-- Barra de Control Estático / Dinámico y Período (sin recorte horizontal) -->
      <div class="glass-card p-4 sm:p-5 space-y-4">
        <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div class="min-w-0">
            <h2 class="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <svg class="w-5 h-5 text-sky-700 dark:text-sky-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
              </svg>
              <span>Indicadores Clave de Desempeño (BI)</span>
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Métricas financieras, comerciales y operativas consolidadas
              @if (lastUpdated()) {
                <span class="ml-1.5 text-slate-400 tabular-nums">• Actualizado {{ lastUpdated() }}</span>
              }
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2 max-w-full">
            <div class="glass-segmented shrink-0">
              <button
                type="button"
                (click)="setMode('STATIC')"
                [class.glass-segment-active]="kpiPrefs.kpiMode() === 'STATIC'"
                class="glass-segment px-3.5 py-1.5 text-xs whitespace-nowrap">
                Estático
              </button>
              <button
                type="button"
                (click)="setMode('DYNAMIC')"
                [class.glass-segment-active]="kpiPrefs.kpiMode() === 'DYNAMIC'"
                class="glass-segment px-3.5 py-1.5 text-xs whitespace-nowrap">
                Dinámico
              </button>
            </div>

            @if (kpiPrefs.kpiMode() === 'DYNAMIC') {
              <div class="glass-segmented flex-wrap max-w-full">
                @for (opt of ranges; track opt.id) {
                  <button
                    type="button"
                    (click)="changeRange(opt.id)"
                    [class.glass-segment-active]="kpiPrefs.range() === opt.id"
                    class="glass-segment px-2.5 py-1.5 text-xs whitespace-nowrap">
                    {{ opt.label }}
                  </button>
                }
              </div>

              <button
                type="button"
                (click)="showCustomizer.set(!showCustomizer())"
                class="lg-btn-secondary px-3 py-2 text-xs whitespace-nowrap shrink-0">
                {{ showCustomizer() ? 'Listo' : 'Personalizar' }}
              </button>
            }

            <button
              type="button"
              (click)="loadOverview()"
              [disabled]="loading()"
              class="lg-btn-primary px-3.5 py-2 text-xs whitespace-nowrap shrink-0">
              <svg class="w-3.5 h-3.5" [class.animate-spin]="loading()" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              <span>Actualizar</span>
            </button>
          </div>
        </div>

        @if (kpiPrefs.kpiMode() === 'DYNAMIC') {
          <div class="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200/70 dark:border-slate-800">
            <span class="text-xs text-slate-500 dark:text-slate-400">
              Modo Dinámico: elige las métricas visibles y el horizonte temporal.
            </span>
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
            <div class="p-4 glass-subcard space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Tarjetas KPI visibles
                  </span>
                  <span class="text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                    ({{ kpiPrefs.effectiveVisibleKpis().length }} de {{ catalog.length }})
                  </span>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                  <button type="button" (click)="kpiPrefs.selectAllKpis()" class="lg-btn-secondary px-2.5 py-1 text-[11px]">
                    Mostrar todos
                  </button>
                  <button type="button" (click)="kpiPrefs.selectEssentialKpis()" class="lg-btn-secondary px-2.5 py-1 text-[11px]">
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
                    [style.border-color]="kpiPrefs.isKpiVisible(item.id) ? 'rgba(255,255,255,0.45)' : 'var(--lg-subcard-border)'">
                    {{ item.label }}
                  </button>
                }
              </div>
            </div>
          }
        }
      </div>

      <!-- Loading Skeleton -->
      @if (loading()) {
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (i of [1,2,3,4,5,6]; track i) {
            <div class="h-28 skeleton-box"></div>
          }
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="h-56 skeleton-box"></div>
          <div class="h-56 skeleton-box"></div>
        </div>
      }

      @if (!loading() && errorType() === 'ENTITLEMENT_LOCKED') {
        <div class="glass-card p-8 sm:p-10 text-center space-y-5 max-w-2xl mx-auto border border-sky-500/30 shadow-xl">
          <div class="w-14 h-14 mx-auto rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-lg shadow-sky-500/20">
            <svg class="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
            </svg>
          </div>
          <div class="space-y-2">
            <h3 class="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Módulo de Analítica y BI Reservado</h3>
            <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">{{ errorMessage() }}</p>
          </div>
          <div class="pt-2 flex flex-wrap items-center justify-center gap-3">
            <a routerLink="/organization" class="glass-btn-primary px-5 py-2.5 text-xs font-semibold">Gestionar Plan</a>
            <a routerLink="/planes" class="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white">Comparar Planes</a>
          </div>
        </div>
      }

      @if (!loading() && errorType() === 'FORBIDDEN') {
        <div class="glass-panel p-8 text-center space-y-3 max-w-lg mx-auto">
          <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200">Acceso Restringido</h3>
          <p class="text-xs text-slate-500 max-w-sm mx-auto">{{ errorMessage() }}</p>
        </div>
      }

      @if (!loading() && errorType() === 'SERVER_ERROR') {
        <div class="glass-panel p-6 text-center space-y-3 max-w-md mx-auto">
          <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200">No se pudo cargar la analítica</h3>
          <p class="text-xs text-slate-500">{{ errorMessage() }}</p>
          <button type="button" (click)="loadOverview()" class="glass-btn-primary px-4 py-2 text-xs font-semibold">Reintentar</button>
        </div>
      }

      @if (!loading() && overview(); as data) {
        <!-- 1. 12 KPIs de Alto Valor (6 en Estático 3×2, personalizables en Dinámico) -->
        <app-kpi-cards-grid [overview]="data" />

        <!-- 2. Gráficos Analíticos SVG -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="glass-card p-5 space-y-4">
            <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
              <span>Composición del Catálogo</span>
              <span class="text-xs font-normal text-slate-400 tabular-nums">{{ data.inventory.totalItems }} total</span>
            </h3>

            @if (data.inventory.totalItems === 0) {
              <div class="h-44 flex items-center justify-center text-xs text-slate-400">
                Aún no hay datos suficientes de artículos registrados
              </div>
            } @else {
              <div class="flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
                <div class="relative w-36 h-36 shrink-0">
                  <svg viewBox="0 0 100 100" class="w-full h-full transform -rotate-90">
                    <circle cx="50" cy="50" r="38" fill="transparent" stroke="currentColor" class="text-slate-100 dark:text-slate-800" stroke-width="14" />
                    <circle cx="50" cy="50" r="38" fill="transparent" stroke="#0284c7" stroke-width="14"
                      [attr.stroke-dasharray]="getDonutStroke(data.inventory, 'FINISHED_GOOD')"
                      stroke-dashoffset="0" />
                    <circle cx="50" cy="50" r="38" fill="transparent" stroke="#10b981" stroke-width="14"
                      [attr.stroke-dasharray]="getDonutStroke(data.inventory, 'RAW_MATERIAL')"
                      [attr.stroke-dashoffset]="getDonutOffset(data.inventory, 'RAW_MATERIAL')" />
                    <circle cx="50" cy="50" r="38" fill="transparent" stroke="#f59e0b" stroke-width="14"
                      [attr.stroke-dasharray]="getDonutStroke(data.inventory, 'WORK_IN_PROGRESS')"
                      [attr.stroke-dashoffset]="getDonutOffset(data.inventory, 'WORK_IN_PROGRESS')" />
                  </svg>
                  <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span class="text-xs text-slate-400">Total</span>
                    <span class="text-base font-bold text-slate-800 dark:text-white tabular-nums">{{ data.inventory.totalItems }}</span>
                  </div>
                </div>

                <div class="space-y-2 text-xs">
                  <div class="flex items-center gap-2">
                    <span class="w-3 h-3 rounded-full bg-sky-600 shrink-0"></span>
                    <span class="text-slate-600 dark:text-slate-300">Producto Terminado:</span>
                    <span class="font-bold text-slate-900 dark:text-white tabular-nums">{{ getFinishedGoodsCount(data.inventory) }}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="w-3 h-3 rounded-full bg-emerald-500 shrink-0"></span>
                    <span class="text-slate-600 dark:text-slate-300">Materia Prima:</span>
                    <span class="font-bold text-slate-900 dark:text-white tabular-nums">{{ getRawMaterialsCount(data.inventory) }}</span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="w-3 h-3 rounded-full bg-amber-500 shrink-0"></span>
                    <span class="text-slate-600 dark:text-slate-300">Subensamble (WIP):</span>
                    <span class="font-bold text-slate-900 dark:text-white tabular-nums">{{ getIntermediateCount(data.inventory) }}</span>
                  </div>
                </div>
              </div>
            }
          </div>

          <div class="glass-card p-5 space-y-4">
            <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
              <span>Artículos con Mayor Disponibilidad</span>
              <span class="text-xs font-normal text-slate-400">Unidades de stock</span>
            </h3>

            @if (!data.inventory.topStockItems || data.inventory.topStockItems.length === 0) {
              <div class="h-44 flex items-center justify-center text-xs text-slate-400">
                Aún no hay existencias registradas en almacenes
              </div>
            } @else {
              <div class="space-y-3 pt-1">
                @for (item of data.inventory.topStockItems; track item.label) {
                  <div class="space-y-1">
                    <div class="flex items-center justify-between text-xs gap-2">
                      <span class="font-medium text-slate-700 dark:text-slate-300 truncate" [title]="item.label">
                        {{ item.label }}
                      </span>
                      <span class="font-mono font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                        {{ item.value | number:'1.0-2' }} u.
                      </span>
                    </div>
                    <div class="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        class="h-full rounded-full bg-sky-600 transition-all duration-500"
                        [style.width.%]="getBarPercentage(item.value, data.inventory.topStockItems)">
                      </div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- 3. Resumen consistente de Pedidos y Red Operativa -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="glass-card p-5 space-y-3">
            <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200">Pedidos de Clientes (Período)</h3>
            <div class="grid grid-cols-3 gap-3 text-center">
              <div class="glass-subcard p-3">
                <p class="text-xs text-slate-500">Activos</p>
                <p class="text-xl font-bold text-amber-700 dark:text-amber-400 mt-1 tabular-nums">{{ data.orders.pendingOrders }}</p>
              </div>
              <div class="glass-subcard p-3">
                <p class="text-xs text-slate-500">Completados</p>
                <p class="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">{{ (data.orders.completedOrders || 0) + (data.orders.deliveredOrders || 0) }}</p>
              </div>
              <div class="glass-subcard p-3">
                <p class="text-xs text-slate-500">Cancelados</p>
                <p class="text-xl font-bold text-slate-600 dark:text-slate-400 mt-1 tabular-nums">{{ data.orders.cancelledOrders }}</p>
              </div>
            </div>
          </div>

          <div class="glass-card p-5 space-y-3">
            <h3 class="text-sm font-bold text-slate-800 dark:text-slate-200">Red Operativa</h3>
            <div class="grid grid-cols-3 gap-3 text-center">
              <div class="glass-subcard p-3">
                <p class="text-xs text-slate-500">Sucursales</p>
                <p class="text-xl font-bold text-sky-800 dark:text-sky-300 mt-1 tabular-nums">{{ data.operations.activeBranches }}</p>
              </div>
              <div class="glass-subcard p-3">
                <p class="text-xs text-slate-500">Almacenes</p>
                <p class="text-xl font-bold text-sky-800 dark:text-sky-300 mt-1 tabular-nums">{{ data.operations.activeWarehouses }}</p>
              </div>
              <div class="glass-subcard p-3">
                <p class="text-xs text-slate-500">Movimientos</p>
                <p class="text-xl font-bold text-slate-800 dark:text-slate-200 mt-1 tabular-nums">{{ data.operations.totalMovementsPeriod }}</p>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class BiDashboardComponent implements OnInit, OnDestroy {
  private readonly analyticsService = inject(AnalyticsService);
  protected readonly kpiPrefs = inject(KpiPreferencesService);

  readonly catalog = KPI_CARD_CATALOG;
  readonly ranges: { id: BiRange; label: string }[] = [
    { id: '7d', label: '7 días' },
    { id: '30d', label: '30 días' },
    { id: '90d', label: '90 días' },
    { id: 'all', label: 'Todo' },
  ];

  readonly showCustomizer = signal<boolean>(false);
  readonly loading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly errorType = signal<'NONE' | 'ENTITLEMENT_LOCKED' | 'FORBIDDEN' | 'SERVER_ERROR'>('NONE');
  readonly overview = signal<BiOverview | null>(null);
  readonly lastUpdated = signal<string>('');

  private autoRefreshTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    effect(() => {
      const enabled = this.kpiPrefs.autoRefresh();
      const sec = this.kpiPrefs.settings().refreshIntervalSec;
      this.clearTimer();
      if (enabled) {
        this.autoRefreshTimer = setInterval(() => this.loadOverview(), sec * 1000);
      }
    });
  }

  ngOnInit(): void {
    this.loadOverview();
  }

  ngOnDestroy(): void {
    this.clearTimer();
  }

  setMode(mode: KpiMode): void {
    this.kpiPrefs.setMode(mode);
    if (mode === 'STATIC') {
      this.showCustomizer.set(false);
    }
    this.loadOverview();
  }

  changeRange(rangeId: BiRange): void {
    if (this.kpiPrefs.range() === rangeId) return;
    this.kpiPrefs.setRange(rangeId);
    this.loadOverview();
  }

  toggleAutoRefresh(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.kpiPrefs.setAutoRefresh(checked);
  }

  loadOverview(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.errorType.set('NONE');
    const activeRange = this.kpiPrefs.kpiMode() === 'STATIC' ? '30d' : this.kpiPrefs.range();

    this.analyticsService.getOverview(activeRange).subscribe({
      next: data => {
        this.overview.set(data);
        this.errorType.set('NONE');
        this.loading.set(false);
        this.lastUpdated.set(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      },
      error: err => {
        const code = err?.error?.error?.code || err?.error?.code;
        const status = err?.status;
        const msg = err?.error?.error?.message || err?.error?.message;

        if (code === 'FEATURE_NOT_INCLUDED_IN_PLAN' || (status === 403 && (msg?.includes('plan contratado') || msg?.includes('plan')))) {
          this.errorType.set('ENTITLEMENT_LOCKED');
          this.errorMessage.set(msg || 'La función de Analítica y BI requiere contar con un plan Profesional o Empresarial.');
        } else if (status === 403) {
          this.errorType.set('FORBIDDEN');
          this.errorMessage.set('Tu rol no cuenta con permisos (REPORTS:READ) para acceder a los reportes analíticos.');
        } else {
          this.errorType.set('SERVER_ERROR');
          this.errorMessage.set(msg || 'Error al obtener indicadores analíticos de la empresa.');
        }
        this.loading.set(false);
      },
    });
  }

  getFinishedGoodsCount(inv: any): number {
    return inv?.itemsByType?.['FINISHED_GOOD'] || 0;
  }

  getRawMaterialsCount(inv: any): number {
    return inv?.itemsByType?.['RAW_MATERIAL'] || 0;
  }

  getIntermediateCount(inv: any): number {
    return inv?.itemsByType?.['WORK_IN_PROGRESS'] || 0;
  }

  getDonutStroke(inv: any, type: string): string {
    const total = inv.totalItems || 1;
    const count = inv.itemsByType?.[type] || 0;
    const circumference = 2 * Math.PI * 38;
    const dash = (count / total) * circumference;
    return `${dash} ${circumference}`;
  }

  getDonutOffset(inv: any, type: string): number {
    const total = inv.totalItems || 1;
    const circumference = 2 * Math.PI * 38;
    if (type === 'RAW_MATERIAL') {
      const fgCount = inv.itemsByType?.['FINISHED_GOOD'] || 0;
      return -((fgCount / total) * circumference);
    }
    if (type === 'WORK_IN_PROGRESS') {
      const fgCount = inv.itemsByType?.['FINISHED_GOOD'] || 0;
      const rmCount = inv.itemsByType?.['RAW_MATERIAL'] || 0;
      return -(((fgCount + rmCount) / total) * circumference);
    }
    return 0;
  }

  getBarPercentage(value: number, topItems: any[]): number {
    if (!topItems || topItems.length === 0) return 0;
    const maxVal = topItems[0]?.value || 1;
    return Math.min(100, Math.max(5, (value / maxVal) * 100));
  }

  private clearTimer(): void {
    if (this.autoRefreshTimer !== null) {
      clearInterval(this.autoRefreshTimer);
      this.autoRefreshTimer = null;
    }
  }
}
