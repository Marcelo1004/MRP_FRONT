import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../auth/auth.service';
import { KpiPreferencesService } from '../../core/services/kpi-preferences.service';

export interface TourStep {
  id: string;
  selector: string;
  title: string;
  description: string;
  module?: string;
  roles?: string[];
  preferredPlacement?: 'bottom' | 'right' | 'left' | 'top';
}

const ALL_TOUR_STEPS: TourStep[] = [
  {
    id: 'sidebar',
    selector: '[data-tour="sidebar-nav"]',
    title: 'Menú de Navegación Operativa',
    description: 'Accede rápidamente a los módulos habilitados según tu rol y el plan de tu organización.',
    preferredPlacement: 'right',
  },
  {
    id: 'store-switcher',
    selector: '[data-tour="store-switcher"]',
    title: 'Selector Multi-Empresa',
    description: 'Cambia de empresa o sucursal activa al instante manteniendo sus datos, catálogo y permisos aislados.',
    preferredPlacement: 'bottom',
  },
  {
    id: 'kpis',
    selector: '[data-tour="dashboard-kpis"]',
    title: 'KPIs Estáticos o Dinámicos',
    description: 'Alterna entre vista ejecutiva fija (Estático) o personaliza qué tarjetas visualizar, el período de análisis y la actualización automática (Dinámico).',
    preferredPlacement: 'bottom',
  },
  {
    id: 'items',
    selector: '[data-tour="nav-items"]',
    title: 'Catálogo de Artículos y BOM',
    description: 'Administra materias primas, subensambles y productos terminados junto con sus listas de materiales multinivel.',
    module: 'ITEMS',
    preferredPlacement: 'right',
  },
  {
    id: 'inventory',
    selector: '[data-tour="nav-inventory"]',
    title: 'Inventario, Kardex y Lotes',
    description: 'Supervisa existencias por almacén, alertas de stock crítico debajo del mínimo de seguridad y trazabilidad por lote.',
    module: 'INVENTORY',
    preferredPlacement: 'right',
  },
  {
    id: 'mrp',
    selector: '[data-tour="nav-mrp"]',
    title: 'Planificación MPS y Motor MRP',
    description: 'Calcula requerimientos netos con explosión multinivel, mermas y tiempos de reposición para generar órdenes sugeridas.',
    module: 'MRP',
    preferredPlacement: 'right',
  },
  {
    id: 'orders',
    selector: '[data-tour="nav-purchase-orders"]',
    title: 'Compras y Fabricación',
    description: 'Convierte resultados MRP en Órdenes de Compra y Órdenes de Fabricación con impacto directo en inventario y Kardex.',
    module: 'PURCHASE_ORDERS',
    preferredPlacement: 'right',
  },
  {
    id: 'analytics',
    selector: '[data-tour="nav-analytics"]',
    title: 'Analítica BI, QBE y Asistente IA',
    description: 'Explora tableros BI, arma consultas estructuradas con QBE o pregunta al Asistente IA sobre métricas reales de tu operación.',
    module: 'REPORTS',
    preferredPlacement: 'right',
  },
  {
    id: 'help',
    selector: '[data-tour="help-trigger"]',
    title: 'Guía Disponible Cuando la Necesites',
    description: 'Puedes volver a abrir este recorrido guiado en cualquier momento desde el botón de ayuda en la barra superior.',
    preferredPlacement: 'bottom',
  },
];

@Injectable({
  providedIn: 'root',
})
export class GuidedTourService {
  private readonly auth = inject(AuthService);
  private readonly kpiPrefs = inject(KpiPreferencesService);

  private readonly activeSignal = signal<boolean>(false);
  private readonly indexSignal = signal<number>(0);

  readonly isActive = this.activeSignal.asReadonly();
  readonly currentIndex = this.indexSignal.asReadonly();

  readonly steps = computed<TourStep[]>(() => {
    if (this.auth.isSuperAdmin()) {
      return [];
    }
    return ALL_TOUR_STEPS.filter(step => {
      if (step.module && !this.auth.canRead(step.module)) {
        return false;
      }
      if (step.roles && !this.auth.hasAnyRole(step.roles) && !this.auth.isAdmin()) {
        return false;
      }
      if (typeof document !== 'undefined' && step.id !== 'kpis') {
        return document.querySelector(step.selector) !== null;
      }
      return true;
    });
  });

  readonly currentStep = computed<TourStep | null>(() => {
    const list = this.steps();
    const idx = this.indexSignal();
    return list[idx] ?? null;
  });

  maybeStartFirstTime(): void {
    if (this.auth.isSuperAdmin()) return;
    if (!this.kpiPrefs.onboardingCompleted()) {
      setTimeout(() => {
        if (!this.kpiPrefs.onboardingCompleted() && !this.activeSignal() && this.steps().length > 0) {
          this.indexSignal.set(0);
          this.activeSignal.set(true);
        }
      }, 450);
    }
  }

  start(): void {
    if (this.steps().length === 0) return;
    this.indexSignal.set(0);
    this.activeSignal.set(true);
  }

  next(): void {
    const list = this.steps();
    if (this.indexSignal() < list.length - 1) {
      this.indexSignal.update(i => i + 1);
    } else {
      this.finish();
    }
  }

  prev(): void {
    if (this.indexSignal() > 0) {
      this.indexSignal.update(i => i - 1);
    }
  }

  skip(): void {
    this.kpiPrefs.markOnboardingCompleted();
    this.activeSignal.set(false);
  }

  finish(): void {
    this.kpiPrefs.markOnboardingCompleted();
    this.activeSignal.set(false);
  }
}
