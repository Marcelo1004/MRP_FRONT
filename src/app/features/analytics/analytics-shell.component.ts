import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { BiDashboardComponent } from './bi-dashboard/bi-dashboard.component';
import { QbeQueryBuilderComponent } from './qbe-query-builder/qbe-query-builder.component';
import { AiAssistantComponent } from './ai-assistant/ai-assistant.component';

type AnalyticsTab = 'bi' | 'qbe' | 'ai';

interface TabItem {
  id: AnalyticsTab;
  label: string;
  badge?: string;
  iconSvg: SafeHtml;
}

@Component({
  selector: 'app-analytics-shell',
  standalone: true,
  imports: [
    CommonModule,
    BiDashboardComponent,
    QbeQueryBuilderComponent,
    AiAssistantComponent,
  ],
  template: `
    <div class="space-y-6 page-enter">
      <!-- Encabezado Principal -->
      <div class="glass-card p-5 sm:p-6">
        <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div class="min-w-0">
            <div class="flex items-center gap-2 mb-1.5">
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 dark:bg-sky-950/80 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-900">
                Analítica y Decisiones
              </span>
              <span class="text-xs text-slate-400">Entorno Multi-Empresa</span>
            </div>
            <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Inteligencia Operativa y Consultas
            </h1>
            <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              Indicadores clave de desempeño configurables, consultas dinámicas QBE y asistente analítico conectado en tiempo real a tu empresa.
            </p>
          </div>

          <!-- 3 Pestañas alineadas en una sola fila -->
          <div class="glass-segmented shrink-0 overflow-x-auto max-w-full">
            @for (tab of tabs; track tab.id) {
              <button
                type="button"
                (click)="switchTab(tab.id)"
                [class.glass-segment-active]="activeTab() === tab.id"
                class="glass-segment px-3.5 py-2 text-xs flex items-center gap-2 whitespace-nowrap shrink-0">
                <span class="w-4 h-4 shrink-0 [&>svg]:w-4 [&>svg]:h-4" [innerHTML]="tab.iconSvg"></span>
                <span>{{ tab.label }}</span>
                @if (tab.badge) {
                  <span class="hidden sm:inline-flex px-1.5 py-0.5 rounded-md text-[10px] font-semibold chip-info">
                    {{ tab.badge }}
                  </span>
                }
              </button>
            }
          </div>
        </div>
      </div>

      <!-- Contenedor Dinámico de la Pestaña Activa -->
      <div>
        @switch (activeTab()) {
          @case ('bi') {
            <app-bi-dashboard />
          }
          @case ('qbe') {
            <app-qbe-query-builder />
          }
          @case ('ai') {
            <app-ai-assistant />
          }
        }
      </div>
    </div>
  `,
})
export class AnalyticsShellComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);

  readonly activeTab = signal<AnalyticsTab>('bi');

  readonly tabs: TabItem[] = [
    {
      id: 'bi',
      label: 'Indicadores BI',
      badge: 'KPIs',
      iconSvg: this.sanitizer.bypassSecurityTrustHtml(`
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
        </svg>
      `),
    },
    {
      id: 'qbe',
      label: 'Consultas Avanzadas (QBE)',
      badge: '14 Entidades',
      iconSvg: this.sanitizer.bypassSecurityTrustHtml(`
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
        </svg>
      `),
    },
    {
      id: 'ai',
      label: 'Asistente IA',
      badge: 'En vivo',
      iconSvg: this.sanitizer.bypassSecurityTrustHtml(`
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
        </svg>
      `),
    },
  ];

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const tabParam = params['tab'] as AnalyticsTab;
      if (tabParam && ['bi', 'qbe', 'ai'].includes(tabParam)) {
        this.activeTab.set(tabParam);
      } else if (params['tab']) {
        this.switchTab('bi');
      }
    });
  }

  switchTab(tabId: AnalyticsTab): void {
    this.activeTab.set(tabId);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: tabId },
      queryParamsHandling: 'merge',
    });
  }
}
