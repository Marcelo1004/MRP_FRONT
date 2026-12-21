import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AuthService } from '../../auth/auth.service';
import { ThemeService } from './theme.service';

export type KpiMode = 'STATIC' | 'DYNAMIC';
export type BiRange = '7d' | '30d' | '90d' | 'all';

export interface KpiCardCatalogItem {
  id: string;
  label: string;
  description: string;
  category: 'FINANCE' | 'ORDERS' | 'INVENTORY' | 'OPERATIONS';
}

export const KPI_CARD_CATALOG: KpiCardCatalogItem[] = [
  { id: 'SALES_REVENUE', label: 'Ventas Cobradas', description: 'Monto pagado, conteo y variación vs. periodo anterior', category: 'FINANCE' },
  { id: 'RECEIVABLES', label: 'Ingresos por Cobrar', description: 'Monto pendiente de pago, validación o contra entrega', category: 'FINANCE' },
  { id: 'AVG_TICKET', label: 'Ticket Promedio', description: 'Venta promedio por pedido pagado', category: 'FINANCE' },
  { id: 'GROSS_MARGIN', label: 'Margen Bruto Estimado', description: '% y monto estimado (solo Administración / Planificación)', category: 'FINANCE' },
  { id: 'OTIF_RATE', label: 'Cumplimiento (OTIF)', description: '% de pedidos completados en o antes de la fecha requerida', category: 'ORDERS' },
  { id: 'ORDER_BACKLOG', label: 'Backlog de Pedidos', description: 'Pedidos activos, monto comprometido y atrasados', category: 'ORDERS' },
  { id: 'DISPUTES_RATE', label: 'Incidencias / Reversiones', description: 'Conteo y % en disputa, cambio, reembolso o cancelados', category: 'ORDERS' },
  { id: 'STOCK_RISK', label: 'Riesgo de Stock Crítico', description: 'Agotados, bajo stock de seguridad y costo de reposición', category: 'INVENTORY' },
  { id: 'INVENTORY_VALUE', label: 'Capital en Inventario', description: 'Stock disponible valorizado a costo estándar en moneda real', category: 'INVENTORY' },
  { id: 'OPEN_PO_COMMITMENT', label: 'Compromiso Compras (PO)', description: 'Monto abierto en órdenes de compra y cuántas vencieron', category: 'OPERATIONS' },
  { id: 'ACTIVE_WO', label: 'Ejecución de Planta (WO)', description: 'Órdenes activas, % avance promedio y atrasadas', category: 'OPERATIONS' },
  { id: 'EXPIRING_BATCHES', label: 'Lotes en Riesgo', description: 'Por vencer (≤30d), vencidos y valor monetario en riesgo', category: 'INVENTORY' },
];

export const STATIC_EXECUTIVE_KPIS: string[] = [
  'SALES_REVENUE',
  'RECEIVABLES',
  'OTIF_RATE',
  'ORDER_BACKLOG',
  'STOCK_RISK',
  'INVENTORY_VALUE',
];

const LEGACY_KPI_MAP: Record<string, string> = {
  activeItems: 'INVENTORY_VALUE',
  valuation: 'INVENTORY_VALUE',
  supplyRisk: 'STOCK_RISK',
  productionMrp: 'ACTIVE_WO',
  pendingOrders: 'ORDER_BACKLOG',
  pendingPurchaseOrders: 'OPEN_PO_COMMITMENT',
  activeWorkOrders: 'ACTIVE_WO',
  expiringBatches: 'EXPIRING_BATCHES',
  orderFulfillment: 'OTIF_RATE',
};

export interface DashboardUserSettings {
  kpiMode: KpiMode;
  visibleKpis: string[];
  range: BiRange;
  autoRefresh: boolean;
  refreshIntervalSec: number;
  onboardingCompleted: boolean;
}

export const DEFAULT_DASHBOARD_SETTINGS: DashboardUserSettings = {
  kpiMode: 'STATIC',
  visibleKpis: [...STATIC_EXECUTIVE_KPIS],
  range: '30d',
  autoRefresh: false,
  refreshIntervalSec: 60,
  onboardingCompleted: false,
};

@Injectable({
  providedIn: 'root',
})
export class KpiPreferencesService {
  private readonly themeService = inject(ThemeService);
  private readonly auth = inject(AuthService);

  private readonly stateSignal = signal<DashboardUserSettings>(this.readLocalSettings());

  readonly settings = this.stateSignal.asReadonly();
  readonly kpiMode = computed(() => this.stateSignal().kpiMode);
  readonly range = computed(() => this.stateSignal().range);
  readonly autoRefresh = computed(() => this.stateSignal().kpiMode === 'DYNAMIC' && this.stateSignal().autoRefresh);
  readonly onboardingCompleted = computed(() => this.stateSignal().onboardingCompleted);

  readonly effectiveVisibleKpis = computed<string[]>(() => {
    const cur = this.stateSignal();
    if (cur.kpiMode === 'STATIC') {
      return STATIC_EXECUTIVE_KPIS;
    }
    return cur.visibleKpis.length > 0 ? cur.visibleKpis : STATIC_EXECUTIVE_KPIS;
  });

  constructor() {
    effect(() => {
      const prefs = this.themeService.activePreferences();
      const rawJson = prefs.customSettingsJson;
      if (!rawJson) {
        const local = this.readLocalSettings();
        this.stateSignal.set(local);
        return;
      }
      try {
        const parsed = JSON.parse(rawJson);
        if (parsed && typeof parsed === 'object') {
          this.stateSignal.set(this.normalizeSettings(parsed));
        }
      } catch {
        // Ignorar JSON corrupto heredado
      }
    });
  }

  isKpiVisible(kpiId: string): boolean {
    return this.effectiveVisibleKpis().includes(kpiId);
  }

  setMode(mode: KpiMode): void {
    this.patch({
      kpiMode: mode,
      autoRefresh: mode === 'STATIC' ? false : this.stateSignal().autoRefresh,
    });
  }

  setRange(range: BiRange): void {
    this.patch({ range });
  }

  toggleKpiVisibility(kpiId: string): void {
    const current = this.stateSignal().visibleKpis;
    const exists = current.includes(kpiId);
    if (exists && current.length <= 1) {
      return;
    }
    const next = exists ? current.filter(id => id !== kpiId) : [...current, kpiId];
    this.patch({ visibleKpis: next });
  }

  selectAllKpis(): void {
    this.patch({ visibleKpis: KPI_CARD_CATALOG.map(k => k.id) });
  }

  selectEssentialKpis(): void {
    this.patch({ visibleKpis: [...STATIC_EXECUTIVE_KPIS] });
  }

  setAutoRefresh(enabled: boolean): void {
    this.patch({ autoRefresh: enabled });
  }

  markOnboardingCompleted(): void {
    if (this.stateSignal().onboardingCompleted) return;
    this.patch({ onboardingCompleted: true });
  }

  resetOnboarding(): void {
    this.patch({ onboardingCompleted: false });
  }

  patch(partial: Partial<DashboardUserSettings>): void {
    const merged = this.normalizeSettings({
      ...this.stateSignal(),
      ...partial,
    });
    this.stateSignal.set(merged);
    this.writeLocalSettings(merged);
    this.persistToServer(merged);
  }

  private normalizeSettings(raw: Partial<DashboardUserSettings>): DashboardUserSettings {
    const kpiMode: KpiMode = raw.kpiMode === 'DYNAMIC' ? 'DYNAMIC' : 'STATIC';
    const validRanges: BiRange[] = ['7d', '30d', '90d', 'all'];
    const range: BiRange = validRanges.includes(raw.range as BiRange) ? (raw.range as BiRange) : '30d';
    const validCatalogIds = new Set(KPI_CARD_CATALOG.map(c => c.id));

    const migrated: string[] = [];
    if (Array.isArray(raw.visibleKpis)) {
      for (const id of raw.visibleKpis) {
        const mapped = validCatalogIds.has(id) ? id : LEGACY_KPI_MAP[id];
        if (mapped && validCatalogIds.has(mapped) && !migrated.includes(mapped)) {
          migrated.push(mapped);
        }
      }
    }

    return {
      kpiMode,
      visibleKpis: migrated.length > 0 ? migrated : [...STATIC_EXECUTIVE_KPIS],
      range,
      autoRefresh: Boolean(raw.autoRefresh),
      refreshIntervalSec: typeof raw.refreshIntervalSec === 'number' && raw.refreshIntervalSec >= 30 ? raw.refreshIntervalSec : 60,
      onboardingCompleted: Boolean(raw.onboardingCompleted),
    };
  }

  private getStorageKey(): string {
    const uid = this.auth.currentUser()?.userId ?? 'anon';
    const oid = this.auth.currentStore()?.organizationId ?? 'default';
    return `mrp_dashboard_settings_${uid}_${oid}`;
  }

  private readLocalSettings(): DashboardUserSettings {
    try {
      const raw = localStorage.getItem(this.getStorageKey());
      if (raw) {
        return this.normalizeSettings(JSON.parse(raw));
      }
    } catch {
      // fallback a defaults
    }
    return { ...DEFAULT_DASHBOARD_SETTINGS };
  }

  private writeLocalSettings(settings: DashboardUserSettings): void {
    try {
      localStorage.setItem(this.getStorageKey(), JSON.stringify(settings));
    } catch {
      // ignorar cuota excedida
    }
  }

  private persistToServer(settings: DashboardUserSettings): void {
    const uid = this.auth.currentUser()?.userId;
    const store = this.auth.currentStore();
    const oid = store?.organizationId;
    if (!uid || !oid) return;

    let baseCustom: Record<string, unknown> = {};
    const existingRaw = this.themeService.activePreferences().customSettingsJson;
    if (existingRaw) {
      try {
        const parsed = JSON.parse(existingRaw);
        if (parsed && typeof parsed === 'object') {
          baseCustom = parsed;
        }
      } catch {
        baseCustom = {};
      }
    }

    const updatedCustom = {
      ...baseCustom,
      ...settings,
    };

    this.themeService
      .savePreferences(
        { customSettingsJson: JSON.stringify(updatedCustom) },
        uid,
        oid,
        store?.organizationCode || store?.organizationName
      )
      .subscribe({ error: () => {} });
  }
}
