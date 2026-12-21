import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AnalyticsService } from '../../../core/services/analytics.service';
import {
  QbeEntityMetadata,
  QbeFieldMetadata,
  QbeFilterCondition,
  QbeOperator,
  QbePageResult,
  QbeQueryRequest,
  SavedQuery,
} from '../../../models/analytics.models';

interface EditableFilterRow {
  field: string;
  operator: QbeOperator;
  value: any;
  secondaryValue?: any;
}

@Component({
  selector: 'app-qbe-query-builder',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-5">
      <!-- ── Encabezado & Consultas Guardadas ─────────────────────────────── -->
      <div class="glass-card p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          </div>
          <div>
            <h2 class="text-base font-bold text-slate-900 dark:text-slate-100">
              Constructor de Consultas QBE (Query By Example)
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Filtros declarativos tipados, aislamiento por organización y paginación sobre {{ metadataList().length || 14 }} entidades de negocio
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2 w-full md:w-auto flex-wrap sm:flex-nowrap">
          <select
            aria-label="Seleccionar consulta guardada"
            [ngModel]="selectedSavedQueryId()"
            (ngModelChange)="selectedSavedQueryId.set($event); onSelectSavedQuery()"
            class="glass-input text-xs py-1.5 px-3 min-w-[210px] w-full sm:w-auto">
            <option [ngValue]="null">-- Consultas Guardadas --</option>
            @for (sq of savedQueries(); track sq.id) {
              <option [ngValue]="sq.id">{{ sq.name }} ({{ sq.entityName }})</option>
            }
          </select>

          @if (selectedSavedQueryId()) {
            <button
              type="button"
              (click)="deleteCurrentSavedQuery()"
              title="Eliminar consulta guardada"
              class="px-2.5 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-semibold transition-colors shrink-0">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          }
        </div>
      </div>

      <!-- ── Alertas de Error / Feedback ──────────────────────────────────── -->
      @if (errorMessage(); as errMsg) {
        <div role="alert" class="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 flex items-center justify-between gap-3 text-xs text-rose-800 dark:text-rose-200">
          <div class="flex items-center gap-2">
            <svg class="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <span>{{ errMsg }}</span>
          </div>
          <button type="button" (click)="errorMessage.set(null)" class="text-rose-600 dark:text-rose-400 hover:underline font-semibold shrink-0">
            Cerrar
          </button>
        </div>
      }

      @if (feedbackMessage(); as fbMsg) {
        <div role="status" class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 flex items-center justify-between gap-3 text-xs text-emerald-800 dark:text-emerald-200">
          <div class="flex items-center gap-2">
            <svg class="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
            <span>{{ fbMsg }}</span>
          </div>
          <button type="button" (click)="feedbackMessage.set(null)" class="text-emerald-700 dark:text-emerald-300 hover:underline font-semibold shrink-0">
            Cerrar
          </button>
        </div>
      }

      <!-- ── Panel Constructor de Filtros ─────────────────────────────────── -->
      <div class="glass-card p-5 space-y-5">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Entidad de Negocio
            </label>
            <select
              aria-label="Seleccionar entidad de negocio"
              [ngModel]="selectedEntityName()"
              (ngModelChange)="selectedEntityName.set($event); onEntityChange()"
              class="glass-input text-xs font-semibold py-2 px-3 w-full">
              @for (ent of metadataList(); track ent.entity) {
                <option [value]="ent.entity">{{ ent.label }} ({{ ent.entity }})</option>
              }
            </select>
          </div>

          <div class="sm:col-span-2 text-xs text-slate-500 dark:text-slate-400">
            @if (currentEntityMetadata(); as meta) {
              <div class="p-2.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 flex flex-wrap items-center gap-1.5">
                <span class="font-semibold text-slate-700 dark:text-slate-200">{{ meta.label }}:</span>
                <span>{{ meta.description }}</span>
                <span class="font-mono text-[11px] text-sky-600 dark:text-sky-400 tabular-nums">({{ meta.fields.length }} campos disponibles)</span>
              </div>
            }
          </div>
        </div>

        <div class="border-t border-slate-200/70 dark:border-slate-800 pt-4">
          <div class="flex items-center justify-between mb-3 gap-2 flex-wrap">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-2">
              <svg class="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
              </svg>
              Condiciones de Filtro (WHERE)
            </h3>
            <button
              type="button"
              (click)="addFilterRow()"
              class="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors flex items-center gap-1">
              <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Agregar Condición
            </button>
          </div>

          @if (filterRows().length === 0) {
            <div class="py-5 px-4 text-center border border-dashed border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-500 dark:text-slate-400">
              Sin condiciones activas. Se mostrarán todos los registros de la entidad en el tenant activo de forma paginada.
            </div>
          } @else {
            <div class="space-y-2.5">
              @for (row of filterRows(); track $index) {
                <div class="glass-subcard p-3 flex flex-wrap md:flex-nowrap items-center gap-2.5">
                  <!-- Campo -->
                  <div class="w-full md:w-1/4">
                    <select
                      aria-label="Seleccionar campo de filtro"
                      [ngModel]="row.field"
                      (ngModelChange)="updateRowField($index, $event)"
                      class="glass-input text-xs font-medium py-1.5 px-2.5 w-full">
                      @for (f of currentFields(); track f.field) {
                        <option [value]="f.field">{{ f.label }} ({{ f.dataType }})</option>
                      }
                    </select>
                  </div>

                  <!-- Operador -->
                  <div class="w-full md:w-1/4">
                    <select
                      aria-label="Seleccionar operador de filtro"
                      [ngModel]="row.operator"
                      (ngModelChange)="updateRowOperator($index, $event)"
                      class="glass-input text-xs font-medium py-1.5 px-2.5 w-full">
                      @for (op of getAllowedOperators(row.field); track op) {
                        <option [value]="op">{{ getOperatorLabel(op) }}</option>
                      }
                    </select>
                  </div>

                  <!-- Valor Principal -->
                  <div class="w-full md:w-1/3">
                    @if (row.operator !== 'IS_NULL' && row.operator !== 'IS_NOT_NULL') {
                      @if (getFieldMeta(row.field)?.dataType === 'BOOLEAN') {
                        <select
                          aria-label="Seleccionar valor booleano"
                          [ngModel]="row.value"
                          (ngModelChange)="updateRowValue($index, $event)"
                          class="glass-input text-xs py-1.5 px-2.5 w-full">
                          <option [ngValue]="true">Verdadero (true)</option>
                          <option [ngValue]="false">Falso (false)</option>
                        </select>
                      } @else if (getFieldMeta(row.field)?.dataType === 'ENUM' && row.operator !== 'IN') {
                        <select
                          aria-label="Seleccionar valor enumerado"
                          [ngModel]="row.value"
                          (ngModelChange)="updateRowValue($index, $event)"
                          class="glass-input text-xs py-1.5 px-2.5 w-full">
                          @for (opt of getFieldMeta(row.field)?.enumOptions; track opt) {
                            <option [value]="opt">{{ opt }}</option>
                          }
                        </select>
                      } @else {
                        <input
                          [type]="row.operator === 'IN' ? 'text' : getFieldInputType(row.field)"
                          [attr.inputmode]="getFieldMeta(row.field)?.dataType === 'NUMBER' ? 'decimal' : null"
                          [ngModel]="row.value"
                          (ngModelChange)="updateRowValue($index, $event)"
                          (keydown.enter)="executeQuery(0)"
                          [placeholder]="getValuePlaceholder(row)"
                          class="glass-input text-xs py-1.5 px-2.5 w-full" />
                      }
                    } @else {
                      <span class="text-xs italic text-slate-400 pl-2">Sin parámetro</span>
                    }
                  </div>

                  <!-- Valor Secundario para BETWEEN -->
                  @if (row.operator === 'BETWEEN') {
                    <div class="w-full md:w-1/4">
                      <input
                        [type]="getFieldInputType(row.field)"
                        [attr.inputmode]="getFieldMeta(row.field)?.dataType === 'NUMBER' ? 'decimal' : null"
                        [ngModel]="row.secondaryValue"
                        (ngModelChange)="updateRowSecondaryValue($index, $event)"
                        (keydown.enter)="executeQuery(0)"
                        placeholder="Hasta..."
                        class="glass-input text-xs py-1.5 px-2.5 w-full" />
                    </div>
                  }

                  <button
                    type="button"
                    (click)="removeFilterRow($index)"
                    title="Eliminar condición"
                    class="p-1.5 text-slate-400 hover:text-rose-600 transition-colors shrink-0">
                    <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              }
            </div>
          }
        </div>

        <!-- Ordenamiento, Tamaño de Página y Acciones -->
        <div class="border-t border-slate-200/70 dark:border-slate-800 pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Ordenar por
            </label>
            <select
              aria-label="Seleccionar campo de ordenamiento"
              [ngModel]="sortField()"
              (ngModelChange)="sortField.set($event)"
              class="glass-input text-xs py-1.5 px-2.5 w-full">
              @for (f of currentFields(); track f.field) {
                <option [value]="f.field">{{ f.label }}</option>
              }
            </select>
          </div>

          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Sentido
            </label>
            <select
              aria-label="Seleccionar sentido de ordenamiento"
              [ngModel]="sortDirection()"
              (ngModelChange)="sortDirection.set($event)"
              class="glass-input text-xs py-1.5 px-2.5 w-full">
              <option value="ASC">Ascendente (ASC)</option>
              <option value="DESC">Descendente (DESC)</option>
            </select>
          </div>

          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Tamaño de Página
            </label>
            <select
              aria-label="Seleccionar tamaño de página"
              [ngModel]="pageSize()"
              (ngModelChange)="pageSize.set($event); onPageSizeChange()"
              class="glass-input text-xs py-1.5 px-2.5 w-full">
              <option [ngValue]="10">10 registros</option>
              <option [ngValue]="25">25 registros</option>
              <option [ngValue]="50">50 registros</option>
              <option [ngValue]="100">100 registros (máx)</option>
            </select>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="executeQuery(0)"
              [disabled]="loadingQuery()"
              class="glass-btn-primary flex-1 py-2 text-xs font-bold flex items-center justify-center gap-2">
              @if (loadingQuery()) {
                <span class="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              } @else {
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
                </svg>
              }
              Ejecutar
            </button>

            <button
              type="button"
              (click)="showSaveModal.set(true)"
              title="Guardar consulta con nombre"
              class="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors">
              Guardar
            </button>
          </div>
        </div>
      </div>

      <!-- ── Modal Guardar Consulta ───────────────────────────────────────── -->
      @if (showSaveModal()) {
        <div class="fixed inset-0 z-[80] lg-backdrop flex items-center justify-center p-4 modal-enter">
          <div class="glass-modal max-w-md w-full p-6 space-y-4 rounded-2xl">
            <h3 class="text-sm font-bold text-slate-900 dark:text-slate-100">
              Guardar Consulta para el Usuario
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Esta consulta quedará asociada exclusivamente a su usuario y a la organización activa actual.
            </p>

            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nombre de la consulta
              </label>
              <input
                type="text"
                [ngModel]="newQueryName()"
                (ngModelChange)="newQueryName.set($event)"
                placeholder="Ej. Artículos activos con stock bajo"
                class="glass-input text-xs py-2 px-3 w-full" />
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                (click)="showSaveModal.set(false)"
                class="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300">
                Cancelar
              </button>
              <button
                type="button"
                (click)="saveCurrentQuery()"
                [disabled]="!newQueryName().trim() || savingQuery()"
                class="glass-btn-primary px-4 py-1.5 text-xs font-bold">
                {{ savingQuery() ? 'Guardando...' : 'Confirmar' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- ── Tabla de Resultados / Skeleton ──────────────────────────────── -->
      @if (loadingQuery() && !queryResult()) {
        <div class="glass-card p-5 space-y-3">
          <div class="skeleton-box h-5 w-48"></div>
          <div class="skeleton-box h-10 w-full"></div>
          <div class="skeleton-box h-10 w-full"></div>
          <div class="skeleton-box h-10 w-full"></div>
        </div>
      } @else if (queryResult(); as res) {
        <div class="glass-card overflow-hidden">
          <div class="p-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs font-bold text-slate-900 dark:text-slate-100">Resultados:</span>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 tabular-nums">
                {{ res.totalElements }} registros encontrados
              </span>
              <span class="text-xs text-slate-400 tabular-nums">
                (Página {{ res.page + 1 }} de {{ res.totalPages || 1 }})
              </span>
            </div>

            <div class="flex items-center gap-2 flex-wrap">
              @if (res.content.length > 0) {
                <button
                  type="button"
                  (click)="exportCsv()"
                  class="px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors">
                  <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  Exportar CSV
                </button>
              }
              <button
                type="button"
                (click)="executeQuery(res.page - 1)"
                [disabled]="res.page === 0 || loadingQuery()"
                class="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800">
                Anterior
              </button>
              <button
                type="button"
                (click)="executeQuery(res.page + 1)"
                [disabled]="res.page >= res.totalPages - 1 || loadingQuery()"
                class="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800">
                Siguiente
              </button>
            </div>
          </div>

          @if (res.content.length === 0) {
            <div class="p-10 text-center space-y-3">
              <div class="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
              </div>
              <p class="text-xs font-medium text-slate-500 dark:text-slate-400">
                No se encontraron registros que cumplan las condiciones para la organización actual.
              </p>
              @if (filterRows().length > 0) {
                <button
                  type="button"
                  (click)="clearFiltersAndRun()"
                  class="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                  Limpiar filtros y reintentar
                </button>
              }
            </div>
          } @else {
            <div class="overflow-x-auto max-h-[500px]">
              <table class="glass-table w-full text-left text-xs border-collapse">
                <thead class="sticky top-0 bg-slate-100/95 dark:bg-slate-900/95 backdrop-blur-xs text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 uppercase tracking-wider text-[11px] font-semibold">
                  <tr>
                    @for (col of res.columns; track col) {
                      <th class="py-2.5 px-3 whitespace-nowrap">{{ formatColumnHeader(col) }}</th>
                    }
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200/60 dark:divide-slate-800/60 text-slate-700 dark:text-slate-200">
                  @for (row of res.content; track $index) {
                    <tr class="hover:bg-slate-500/5 transition-colors">
                      @for (col of res.columns; track col) {
                        <td class="py-2.5 px-3 whitespace-nowrap font-mono text-[11px] tabular-nums">
                          {{ formatCellValue(row[col]) }}
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class QbeQueryBuilderComponent implements OnInit {
  private readonly analyticsService = inject(AnalyticsService);

  readonly metadataList = signal<QbeEntityMetadata[]>([]);
  readonly savedQueries = signal<SavedQuery[]>([]);
  readonly queryResult = signal<QbePageResult | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly feedbackMessage = signal<string | null>(null);

  readonly selectedEntityName = signal<string>('ITEM');
  readonly selectedSavedQueryId = signal<number | null>(null);
  readonly filterRows = signal<EditableFilterRow[]>([]);
  readonly sortField = signal<string>('id');
  readonly sortDirection = signal<'ASC' | 'DESC'>('DESC');
  readonly pageSize = signal<number>(25);
  readonly currentPage = signal<number>(0);

  readonly loadingQuery = signal<boolean>(false);
  readonly savingQuery = signal<boolean>(false);
  readonly showSaveModal = signal<boolean>(false);
  readonly newQueryName = signal<string>('');

  ngOnInit(): void {
    this.loadMetadata();
    this.loadSavedQueries();
  }

  loadMetadata(): void {
    this.analyticsService.getQbeMetadata().subscribe({
      next: data => {
        this.metadataList.set(data);
        if (data.length > 0 && !data.some(d => d.entity === this.selectedEntityName())) {
          this.selectedEntityName.set(data[0].entity);
        }
        this.initDefaultField();
        if (data.length > 0) {
          this.executeQuery(0);
        }
      },
      error: err => {
        this.errorMessage.set(this.extractError(err, 'No se pudo cargar el catálogo de entidades QBE.'));
      },
    });
  }

  loadSavedQueries(): void {
    this.analyticsService.listSavedQueries().subscribe({
      next: data => this.savedQueries.set(data),
      error: err => {
        this.errorMessage.set(this.extractError(err, 'No se pudieron cargar las consultas guardadas.'));
      },
    });
  }

  currentEntityMetadata(): QbeEntityMetadata | undefined {
    const entity = this.selectedEntityName();
    return this.metadataList().find(m => m.entity === entity);
  }

  currentFields(): QbeFieldMetadata[] {
    return this.currentEntityMetadata()?.fields || [];
  }

  initDefaultField(): void {
    const fields = this.currentFields();
    if (fields.length > 0) {
      this.sortField.set(fields.some(f => f.field === 'id') ? 'id' : fields[0].field);
    }
  }

  onEntityChange(): void {
    this.filterRows.set([]);
    this.errorMessage.set(null);
    this.initDefaultField();
    this.executeQuery(0);
  }

  addFilterRow(): void {
    const fields = this.currentFields();
    if (fields.length === 0) return;
    const firstField = fields[0];
    let initialValue: any = '';
    if (firstField.dataType === 'BOOLEAN') {
      initialValue = true;
    } else if (firstField.dataType === 'ENUM') {
      initialValue = firstField.enumOptions?.[0] ?? '';
    }
    this.filterRows.update(rows => [
      ...rows,
      {
        field: firstField.field,
        operator: firstField.allowedOperators[0] || 'EQ',
        value: initialValue,
      },
    ]);
  }

  removeFilterRow(index: number): void {
    this.filterRows.update(rows => rows.filter((_, i) => i !== index));
  }

  clearFiltersAndRun(): void {
    this.filterRows.set([]);
    this.executeQuery(0);
  }

  updateRowField(index: number, newField: string): void {
    const meta = this.getFieldMeta(newField);
    this.filterRows.update(rows =>
      rows.map((row, idx) => {
        if (idx !== index) return row;
        if (!meta) return { ...row, field: newField };
        const nextOp = meta.allowedOperators.includes(row.operator)
          ? row.operator
          : meta.allowedOperators[0] || 'EQ';
        let nextVal: any = '';
        if (nextOp === 'IN') {
          nextVal = '';
        } else if (meta.dataType === 'BOOLEAN') {
          nextVal = true;
        } else if (meta.dataType === 'ENUM' && meta.enumOptions?.length) {
          nextVal = meta.enumOptions[0];
        }
        return { field: newField, operator: nextOp, value: nextVal, secondaryValue: undefined };
      })
    );
  }

  updateRowOperator(index: number, newOp: QbeOperator): void {
    this.filterRows.update(rows =>
      rows.map((row, idx) => {
        if (idx !== index) return row;
        const meta = this.getFieldMeta(row.field);
        let nextVal = row.value;
        if (meta) {
          if (newOp === 'IN' && typeof row.value !== 'string') {
            nextVal = '';
          } else if (
            newOp !== 'IN' &&
            meta.dataType === 'ENUM' &&
            meta.enumOptions?.length &&
            !meta.enumOptions.includes(row.value)
          ) {
            nextVal = meta.enumOptions[0];
          }
        }
        return {
          ...row,
          operator: newOp,
          value: nextVal,
          secondaryValue: newOp === 'BETWEEN' ? row.secondaryValue : undefined,
        };
      })
    );
  }

  updateRowValue(index: number, newValue: any): void {
    this.filterRows.update(rows =>
      rows.map((row, idx) => (idx === index ? { ...row, value: newValue } : row))
    );
  }

  updateRowSecondaryValue(index: number, newSecondary: any): void {
    this.filterRows.update(rows =>
      rows.map((row, idx) => (idx === index ? { ...row, secondaryValue: newSecondary } : row))
    );
  }

  getFieldMeta(fieldName: string): QbeFieldMetadata | undefined {
    return this.currentFields().find(f => f.field === fieldName);
  }

  getAllowedOperators(fieldName: string): QbeOperator[] {
    return this.getFieldMeta(fieldName)?.allowedOperators || ['EQ'];
  }

  getFieldInputType(fieldName: string): string {
    const meta = this.getFieldMeta(fieldName);
    if (meta?.dataType === 'DATE') return 'date';
    return 'text';
  }

  getValuePlaceholder(row: EditableFilterRow): string {
    if (row.operator === 'IN') {
      return 'Valores separados por coma (ej: APPROVED, ORDERED)';
    }
    const meta = this.getFieldMeta(row.field);
    if (meta?.dataType === 'NUMBER') {
      return 'Ej: 15 o 12.50';
    }
    return 'Valor de búsqueda...';
  }

  getOperatorLabel(op: QbeOperator): string {
    const map: Record<QbeOperator, string> = {
      EQ: '= (Igual)',
      NE: '!= (Diferente)',
      CONTAINS: 'Contiene texto',
      STARTS_WITH: 'Empieza con',
      ENDS_WITH: 'Termina con',
      GT: '> Mayor que',
      GTE: '>= Mayor o igual',
      LT: '< Menor que',
      LTE: '<= Menor o igual',
      BETWEEN: 'Entre (Rango)',
      IN: 'En lista (separada por comas)',
      IS_NULL: 'Es nulo',
      IS_NOT_NULL: 'No es nulo',
    };
    return map[op] || op;
  }

  onPageSizeChange(): void {
    this.executeQuery(0);
  }

  executeQuery(page: number): void {
    const rows = this.filterRows();
    for (const r of rows) {
      if (r.operator === 'BETWEEN') {
        const v1 = r.value !== null && r.value !== undefined ? String(r.value).trim() : '';
        const v2 = r.secondaryValue !== null && r.secondaryValue !== undefined ? String(r.secondaryValue).trim() : '';
        if (!v1 || !v2) {
          this.errorMessage.set('El operador "Entre (Rango)" requiere tanto el valor inicial como el valor final.');
          return;
        }
      }
    }

    const nextPage = Math.max(0, page);
    this.currentPage.set(nextPage);
    this.loadingQuery.set(true);
    this.errorMessage.set(null);

    const filters: QbeFilterCondition[] = rows
      .filter(
        r =>
          r.operator === 'IS_NULL' ||
          r.operator === 'IS_NOT_NULL' ||
          (r.value !== null && r.value !== undefined && String(r.value).trim() !== '')
      )
      .map(r => ({
        field: r.field,
        operator: r.operator,
        value: typeof r.value === 'string' ? r.value.trim() : r.value,
        secondaryValue: typeof r.secondaryValue === 'string' ? r.secondaryValue.trim() : r.secondaryValue,
      }));

    const request: QbeQueryRequest = {
      entity: this.selectedEntityName(),
      filters,
      sort: [{ field: this.sortField(), direction: this.sortDirection() }],
      page: nextPage,
      size: this.pageSize(),
    };

    this.analyticsService.executeQbeQuery(request).subscribe({
      next: res => {
        this.queryResult.set(res);
        this.loadingQuery.set(false);
      },
      error: err => {
        this.errorMessage.set(
          this.extractError(err, 'Error al ejecutar la consulta dinámica. Verifique los filtros ingresados.')
        );
        this.loadingQuery.set(false);
      },
    });
  }

  saveCurrentQuery(): void {
    const queryName = this.newQueryName().trim();
    if (!queryName) return;
    this.savingQuery.set(true);
    this.errorMessage.set(null);

    const filters: QbeFilterCondition[] = this.filterRows().map(r => ({
      field: r.field,
      operator: r.operator,
      value: typeof r.value === 'string' ? r.value.trim() : r.value,
      secondaryValue: typeof r.secondaryValue === 'string' ? r.secondaryValue.trim() : r.secondaryValue,
    }));

    const entity = this.selectedEntityName();
    const queryRequest: QbeQueryRequest = {
      entity,
      filters,
      sort: [{ field: this.sortField(), direction: this.sortDirection() }],
      page: 0,
      size: this.pageSize(),
    };

    this.analyticsService
      .saveQuery({
        name: queryName,
        entity,
        queryRequest,
      })
      .subscribe({
        next: saved => {
          this.savingQuery.set(false);
          this.showSaveModal.set(false);
          this.newQueryName.set('');
          this.feedbackMessage.set(`Consulta "${saved.name}" guardada correctamente.`);
          this.loadSavedQueries();
          this.selectedSavedQueryId.set(saved.id);
        },
        error: err => {
          this.errorMessage.set(this.extractError(err, 'No se pudo guardar la consulta.'));
          this.savingQuery.set(false);
        },
      });
  }

  onSelectSavedQuery(): void {
    const savedId = this.selectedSavedQueryId();
    if (!savedId) return;
    const sq = this.savedQueries().find(q => q.id === savedId);
    if (!sq) return;

    try {
      const parsed: QbeQueryRequest = JSON.parse(sq.queryPayload);
      this.selectedEntityName.set(sq.entityName);
      this.filterRows.set(
        (parsed.filters || []).map(f => ({
          field: f.field,
          operator: f.operator,
          value: f.value,
          secondaryValue: f.secondaryValue,
        }))
      );
      if (parsed.sort && parsed.sort.length > 0) {
        this.sortField.set(parsed.sort[0].field);
        this.sortDirection.set(parsed.sort[0].direction);
      } else {
        this.initDefaultField();
      }
      this.pageSize.set(parsed.size || 25);
      this.errorMessage.set(null);
      this.executeQuery(0);
    } catch {
      this.errorMessage.set('El formato de la consulta guardada no es válido.');
    }
  }

  deleteCurrentSavedQuery(): void {
    const id = this.selectedSavedQueryId();
    if (!id) return;
    this.analyticsService.deleteSavedQuery(id).subscribe({
      next: () => {
        this.selectedSavedQueryId.set(null);
        this.feedbackMessage.set('Consulta guardada eliminada correctamente.');
        this.loadSavedQueries();
      },
      error: err => {
        this.errorMessage.set(this.extractError(err, 'No se pudo eliminar la consulta guardada.'));
      },
    });
  }

  exportCsv(): void {
    const res = this.queryResult();
    if (!res || res.content.length === 0) return;
    const escapeCell = (val: unknown): string => {
      const str = this.formatCellValue(val);
      return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const header = res.columns.map(c => escapeCell(this.formatColumnHeader(c))).join(',');
    const rows = res.content.map(row => res.columns.map(col => escapeCell(row[col])).join(','));
    const csv = '\uFEFF' + [header, ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consulta-${this.selectedEntityName().toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  formatColumnHeader(col: string): string {
    const meta = this.getFieldMeta(col);
    return meta ? meta.label : col;
  }

  formatCellValue(val: any): string {
    if (val === null || val === undefined) return '-';
    if (typeof val === 'boolean') return val ? 'SÍ' : 'NO';
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
  }

  private extractError(err: any, fallback: string): string {
    return err?.error?.error?.message || err?.error?.message || fallback;
  }
}
