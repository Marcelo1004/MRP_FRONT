import { Component, computed, inject, input } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { BiOverview } from '../../models/analytics.models';
import { KpiPreferencesService } from '../../core/services/kpi-preferences.service';

const CURRENCY_SYMBOL_MAP: Record<string, string> = {
  BOB: 'Bs',
  USD: '$',
  EUR: '€',
  GBP: '£',
  BRL: 'R$',
  ARS: 'ARS $',
  CLP: 'CLP $',
  PEN: 'S/',
  MXN: 'MXN $',
  CNY: '¥',
};

@Component({
  selector: 'app-kpi-cards-grid',
  standalone: true,
  imports: [CommonModule, DecimalPipe],
  template: `
    <div
      class="grid gap-4"
      [ngClass]="kpiPrefs.kpiMode() === 'STATIC'
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'">

      <!-- 1. SALES_REVENUE -->
      @if (kpiPrefs.isKpiVisible('SALES_REVENUE')) {
        <div class="glass-card glass-card-interactive p-4 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Ventas Cobradas</span>
            <span class="chip-success text-[10px]">Ingresos</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums truncate">
            {{ money(exec()?.salesRevenuePaid ?? 0) }}
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
            <span class="text-slate-600 dark:text-slate-400">{{ exec()?.paidOrdersCount ?? 0 }} pedidos pagados</span>
            @if ((exec()?.salesVariationPct ?? 0) !== 0) {
              <span
                class="font-bold"
                [class.text-emerald-700]="(exec()?.salesVariationPct ?? 0) > 0"
                [class.dark:text-emerald-400]="(exec()?.salesVariationPct ?? 0) > 0"
                [class.text-rose-700]="(exec()?.salesVariationPct ?? 0) < 0"
                [class.dark:text-rose-400]="(exec()?.salesVariationPct ?? 0) < 0">
                {{ (exec()?.salesVariationPct ?? 0) > 0 ? '+' : '' }}{{ (exec()?.salesVariationPct ?? 0) | number:'1.0-1' }}% vs. ant.
              </span>
            }
          </div>
        </div>
      }

      <!-- 2. RECEIVABLES -->
      @if (kpiPrefs.isKpiVisible('RECEIVABLES')) {
        <div class="glass-card glass-card-interactive p-4 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Ingresos por Cobrar</span>
            <span class="chip-warning text-[10px]">Pendiente</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums truncate">
            {{ money(exec()?.receivablesAmount ?? 0) }}
          </div>
          <p class="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
            {{ exec()?.receivablesOrdersCount ?? 0 }} pedidos por validar o contra entrega
          </p>
        </div>
      }

      <!-- 3. AVG_TICKET -->
      @if (kpiPrefs.isKpiVisible('AVG_TICKET')) {
        <div class="glass-card glass-card-interactive p-4 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Ticket Promedio</span>
            <span class="chip-info text-[10px]">Comercial</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums truncate">
            {{ money(exec()?.averageTicket ?? 0) }}
          </div>
          <p class="text-[11px] text-slate-600 dark:text-slate-400">
            Promedio por pedido cobrado
          </p>
        </div>
      }

      <!-- 4. GROSS_MARGIN (solo ADMIN / PLANNER) -->
      @if (kpiPrefs.isKpiVisible('GROSS_MARGIN') && exec()?.marginVisible) {
        <div class="glass-card glass-card-interactive p-4 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Margen Bruto Estimado</span>
            <span class="chip-success text-[10px]">Rentabilidad</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {{ (exec()?.grossMarginPct ?? 0) | number:'1.0-1' }}%
          </div>
          <p class="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
            {{ money(exec()?.grossMarginAmount ?? 0) }} estimado (venta - costo est.)
          </p>
        </div>
      }

      <!-- 5. OTIF_RATE -->
      @if (kpiPrefs.isKpiVisible('OTIF_RATE')) {
        <div class="glass-card glass-card-interactive p-4 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Cumplimiento (OTIF)</span>
            <span class="chip-success text-[10px]">Entrega</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {{ (exec()?.otifRatePct ?? 0) | number:'1.0-1' }}%
          </div>
          <p class="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
            {{ exec()?.otifOnTimeCount ?? 0 }} de {{ exec()?.otifEvaluatedCount ?? 0 }} completados a tiempo
          </p>
        </div>
      }

      <!-- 6. ORDER_BACKLOG -->
      @if (kpiPrefs.isKpiVisible('ORDER_BACKLOG')) {
        <div class="glass-card glass-card-interactive p-4 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Backlog de Pedidos</span>
            <span class="chip-info text-[10px]">Activos</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {{ exec()?.backlogOrdersCount ?? overview().orders.pendingOrders }}
            <span class="text-xs font-normal text-slate-500">activos</span>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
            <span class="text-slate-600 dark:text-slate-400">{{ money(exec()?.backlogAmount ?? 0) }}</span>
            @if ((exec()?.overdueBacklogOrdersCount ?? 0) > 0) {
              <span class="chip-danger">{{ exec()?.overdueBacklogOrdersCount }} atrasados</span>
            }
          </div>
        </div>
      }

      <!-- 7. DISPUTES_RATE -->
      @if (kpiPrefs.isKpiVisible('DISPUTES_RATE')) {
        <div class="glass-card glass-card-interactive p-4 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Incidencias / Reversiones</span>
            <span [class]="(exec()?.disputesCount ?? 0) > 0 ? 'chip-danger text-[10px]' : 'chip-neutral text-[10px]'">Calidad</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {{ (exec()?.disputesRatePct ?? 0) | number:'1.0-1' }}%
          </div>
          <p class="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
            {{ exec()?.disputesCount ?? 0 }} en disputa, cambio, reembolso o cancelados
          </p>
        </div>
      }

      <!-- 8. STOCK_RISK -->
      @if (kpiPrefs.isKpiVisible('STOCK_RISK')) {
        <div class="glass-card glass-card-interactive p-4 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Riesgo de Stock Crítico</span>
            <span class="chip-warning text-[10px]">Alertas</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {{ (exec()?.outOfStockCount ?? overview().inventory.zeroStockCount) + (exec()?.lowStockCount ?? overview().inventory.lowStockCount) }}
            <span class="text-xs font-normal text-slate-500">ítems</span>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
            <span class="chip-danger">{{ exec()?.outOfStockCount ?? overview().inventory.zeroStockCount }} Agot.</span>
            <span class="chip-warning">{{ exec()?.lowStockCount ?? overview().inventory.lowStockCount }} Bajo seg.</span>
            <span class="text-slate-500 dark:text-slate-400">Rep.: {{ money(exec()?.estimatedRestockCost ?? 0) }}</span>
          </div>
        </div>
      }

      <!-- 9. INVENTORY_VALUE -->
      @if (kpiPrefs.isKpiVisible('INVENTORY_VALUE')) {
        <div class="glass-card glass-card-interactive p-4 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Capital en Inventario</span>
            <span class="chip-neutral text-[10px]">{{ currencyCode() }}</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums truncate">
            {{ money(exec()?.inventoryValuationCost ?? overview().inventory.inventoryValuationCost ?? 0) }}
          </div>
          <p class="text-[11px] text-slate-600 dark:text-slate-400">
            Disponible valorizado a costo estándar
          </p>
        </div>
      }

      <!-- 10. OPEN_PO_COMMITMENT -->
      @if (kpiPrefs.isKpiVisible('OPEN_PO_COMMITMENT')) {
        <div class="glass-card glass-card-interactive p-4 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Compromiso Compras (PO)</span>
            <span class="chip-neutral text-[10px]">Abastec.</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums truncate">
            {{ money(exec()?.openPoAmount ?? 0) }}
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
            <span class="text-slate-600 dark:text-slate-400">{{ exec()?.openPoCount ?? 0 }} POs abiertas</span>
            @if ((exec()?.overduePoCount ?? 0) > 0) {
              <span class="chip-danger">{{ exec()?.overduePoCount }} vencidas</span>
            }
          </div>
        </div>
      }

      <!-- 11. ACTIVE_WO -->
      @if (kpiPrefs.isKpiVisible('ACTIVE_WO')) {
        <div class="glass-card glass-card-interactive p-4 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Ejecución de Planta (WO)</span>
            <span class="chip-info text-[10px]">Planta</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {{ exec()?.activeWoCount ?? 0 }}
            <span class="text-xs font-normal text-slate-500">activas</span>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
            <span class="text-slate-600 dark:text-slate-400">Avance prom.: {{ (exec()?.avgWoProgressPct ?? 0) | number:'1.0-1' }}%</span>
            @if ((exec()?.overdueWoCount ?? 0) > 0) {
              <span class="chip-danger">{{ exec()?.overdueWoCount }} atrasadas</span>
            }
          </div>
        </div>
      }

      <!-- 12. EXPIRING_BATCHES -->
      @if (kpiPrefs.isKpiVisible('EXPIRING_BATCHES')) {
        <div class="glass-card glass-card-interactive p-4 space-y-2">
          <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Lotes en Riesgo</span>
            <span class="chip-warning text-[10px]">≤ 30d</span>
          </div>
          <div class="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums truncate">
            {{ money(exec()?.expiringBatchesValue ?? 0) }}
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
            <span class="chip-warning">{{ exec()?.expiringBatchesCount ?? 0 }} por vencer</span>
            @if ((exec()?.expiredBatchesCount ?? 0) > 0) {
              <span class="chip-danger">{{ exec()?.expiredBatchesCount }} vencidos</span>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class KpiCardsGridComponent {
  readonly overview = input.required<BiOverview>();
  protected readonly kpiPrefs = inject(KpiPreferencesService);

  protected readonly exec = computed(() => this.overview().executive);
  protected readonly currencyCode = computed(() => (this.overview().baseCurrency || 'BOB').toUpperCase());

  protected money(value: number): string {
    const code = this.currencyCode();
    const symbol = CURRENCY_SYMBOL_MAP[code] || code;
    const formatted = Number(value || 0).toLocaleString('es-BO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${symbol} ${formatted}`;
  }
}
