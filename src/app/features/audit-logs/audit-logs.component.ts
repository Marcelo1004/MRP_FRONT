import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuditLogService } from '../../core/services/audit-log.service';
import { TenantService } from '../../core/services/tenant.service';
import { AuditLogEntry, AuditLogFilter } from '../../models/audit-log.models';
import { ToastService } from '../../shared/toast/toast.service';
import {
 translateModule,
 translateAction,
 translateResult,
 formatEntityAffected,
 extractDiffEntries,
 FormattedDiffEntry,
 isCreateAction,
 extractCreatedSummary,
 getSemanticDescription,
 CreatedSummaryEntry,
} from '../../core/utils/audit-display.util';

@Component({
 selector: 'app-audit-logs',
 standalone: true,
 imports: [CommonModule, FormsModule],
 template: `
 <div class="space-y-6 page-enter">
 <!-- Header -->
 <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 glass-card p-6 rounded-2xl ">
 <div>
 <div class="flex items-center gap-3">
 <div class="w-10 h-10 rounded-xl bg-sky-50 text-sky-800 border border-sky-100 flex items-center justify-center font-bold">
 <svg class="w-6 h-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 </div>
 <div>
 <h1 class="text-xl font-bold text-slate-900 tracking-tight">Bitácora de Auditoría Inmutable</h1>
 <p class="text-xs text-slate-600">Trazabilidad completa, accesos y operaciones seguras de la empresa</p>
 </div>
 </div>
 </div>

 <div class="flex items-center gap-3 flex-wrap">
 <button
 type="button"
 (click)="exportTenantJson()"
 [disabled]="exportingJson()"
 class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-colors">
 <svg class="w-4 h-4 text-slate-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
 </svg>
 <span>{{ exportingJson() ? 'Exportando Datos...' : 'Exportar Datos Empresa' }}</span>
 </button>

 <button
 type="button"
 (click)="exportCsv()"
 [disabled]="exportingCsv()"
 class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-sky-800 hover:bg-sky-900 shadow-sm transition-colors">
 <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
 </svg>
 <span>{{ exportingCsv() ? 'Generando CSV...' : 'Exportar Bitácora CSV' }}</span>
 </button>
 </div>
 </div>

 <!-- Filters Panel -->
 <div class="glass-card p-5 rounded-2xl space-y-4">
 <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">Buscar (texto libre)</label>
 <input
 type="text"
 [(ngModel)]="searchQuery"
 (keyup.enter)="applyFilters()"
 placeholder="Buscar acción, usuario, IP..."
 class="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-600" />
 </div>

 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">Módulo</label>
 <select
 [(ngModel)]="filterModule"
 (change)="applyFilters()"
 class="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 glass-input">
 <option value="">Todos los módulos</option>
 <option value="ITEMS">Artículos</option>
 <option value="SUPPLIERS">Proveedores</option>
 <option value="BOM">Lista de Materiales</option>
 <option value="MPS">Plan de Producción</option>
 <option value="INVENTORY">Inventario</option>
 <option value="MRP">Plan MRP</option>
 <option value="CUSTOMER_ORDERS">Pedidos de Clientes</option>
 <option value="BRANCHES">Sucursales</option>
 <option value="WAREHOUSES">Almacenes</option>
 <option value="USERS">Usuarios internos</option>
 <option value="ROLES">Roles y Permisos</option>
 <option value="ORGANIZATION">Configuración de Empresa</option>
 <option value="AUDIT_LOGS">Bitácora de Auditoría</option>
 <option value="SUBSCRIPTIONS">Suscripciones</option>
 <option value="PLANS">Planes SaaS</option>
 <option value="UOM">Unidades de Medida</option>
 </select>
 </div>

 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">Resultado</label>
 <select
 [(ngModel)]="filterResult"
 (change)="applyFilters()"
 class="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 glass-input">
 <option value="">Todos los resultados</option>
 <option value="SUCCESS">Exitoso</option>
 <option value="FAILED">Fallido</option>
 <option value="BLOCKED">Bloqueado</option>
 <option value="DENIED">Denegado</option>
 </select>
 </div>

 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">Acción</label>
 <input
 type="text"
 [(ngModel)]="filterAction"
 (keyup.enter)="applyFilters()"
 placeholder="Ej: UPDATE, CREATE..."
 class="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-600" />
 </div>
 </div>

 <div class="flex items-center justify-between pt-2 border-t border-slate-100">
 <span class="text-xs text-slate-600">
 Total: <strong>{{ totalElements() }}</strong> registros
 </span>

 <div class="flex items-center gap-2">
 <button
 type="button"
 (click)="resetFilters()"
 class="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 transition-colors">
 Limpiar Filtros
 </button>
 <button
 type="button"
 (click)="applyFilters()"
 class="px-4 py-1.5 text-xs font-bold text-white bg-sky-800 hover:bg-sky-900 rounded-lg transition-colors shadow-sm">
 Aplicar Filtros
 </button>
 </div>
 </div>
 </div>

 <!-- Logs Table -->
 <div class="glass-card rounded-2xl overflow-hidden">
 <div class="overflow-x-auto">
 <table class="glass-table w-full text-left text-xs text-slate-700">
 <thead class="bg-slate-100 border-b text-[11px] font-bold text-slate-800 uppercase tracking-wider">
 <tr>
 <th class="px-3.5 py-3">Fecha y hora</th>
 <th class="px-3 py-3">Usuario</th>
 <th class="px-3 py-3">Correo</th>
 <th class="px-3 py-3">Nombre</th>
 <th class="px-3 py-3">Empresa</th>
 <th class="px-3 py-3">Acción</th>
 <th class="px-3 py-3">Módulo</th>
 <th class="px-3 py-3">Registro afectado</th>
 <th class="px-3 py-3">Resultado</th>
 <th class="px-3 py-3">IP</th>
 <th class="px-3 py-3 text-right">Detalle</th>
 </tr>
 </thead>
 <tbody class="divide-y divide-slate-100">
 @if (loading()) {
 <tr>
 <td colspan="11" class="text-center py-10 text-slate-500">
 <div class="inline-block animate-spin rounded-full h-6 w-6 border-2 border-sky-800 border-t-transparent mb-2"></div>
 <p>Cargando bitácora de auditoría...</p>
 </td>
 </tr>
 } @else if (logs().length === 0) {
 <tr>
 <td colspan="11" class="text-center py-12 text-slate-500">
 <svg class="w-10 h-10 mx-auto text-slate-400 mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
 </svg>
 No se encontraron registros de auditoría para los criterios seleccionados.
 </td>
 </tr>
 } @else {
 @for (log of logs(); track log.id) {
 <tr class="hover: transition-colors">
 <td class="px-3.5 py-3 whitespace-nowrap font-mono text-[11px] text-slate-600">
 {{ log.createdAt | date:'yyyy-MM-dd HH:mm:ss' }}
 </td>
 <td class="px-3 py-3 font-semibold text-slate-900 whitespace-nowrap">
 {{ log.usernameSnapshot || 'ANÓNIMO' }}
 </td>
 <td class="px-3 py-3 text-slate-600 truncate max-w-[140px]" [title]="log.actorEmail || '-'">
 {{ log.actorEmail || '-' }}
 </td>
 <td class="px-3 py-3 text-slate-800 font-medium truncate max-w-[140px]" [title]="log.actorFullName || '-'">
 {{ log.actorFullName || '-' }}
 </td>
 <td class="px-3 py-3 text-slate-700 whitespace-nowrap">
 {{ log.organizationName || log.organizationCode || '-' }}
 </td>
 <td class="px-3 py-3">
 <span class="chip-action">
 {{ getActionLabel(log.action) }}
 </span>
 </td>
 <td class="px-3 py-3 font-medium text-slate-700 whitespace-nowrap">
 {{ getModuleLabel(log.module) }}
 </td>
 <td class="px-3 py-3 text-slate-700 truncate max-w-[160px]" [title]="getEntityLabel(log)">
 {{ getEntityLabel(log) }}
 </td>
 <td class="px-3 py-3 whitespace-nowrap">
 <span
 class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
 [class.bg-emerald-50]="log.result === 'SUCCESS'"
 [class.text-emerald-800]="log.result === 'SUCCESS'"
 [class.border]="true"
 [class.border-emerald-300]="log.result === 'SUCCESS'"
 [class.bg-rose-50]="log.result === 'FAILED'"
 [class.text-rose-800]="log.result === 'FAILED'"
 [class.border-rose-300]="log.result === 'FAILED'"
 [class.bg-amber-50]="log.result === 'BLOCKED'"
 [class.text-amber-800]="log.result === 'BLOCKED'"
 [class.border-amber-300]="log.result === 'BLOCKED'"
 [class.bg-purple-50]="log.result === 'DENIED'"
 [class.text-purple-800]="log.result === 'DENIED'"
 [class.border-purple-300]="log.result === 'DENIED'">
 {{ getResultLabel(log.result) }}
 </span>
 </td>
 <td class="px-3 py-3 font-mono text-[11px] whitespace-nowrap ip-address">
 <span class="ip-address">{{ log.ipAddress || '127.0.0.1' }}</span>
 </td>
 <td class="px-3 py-3 text-right whitespace-nowrap">
 <button
 type="button"
 (click)="viewDetails(log)"
 class="table-action-btn table-action-edit"
 title="Ver detalle del evento">
 <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
 <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
 </svg>
 </button>
 </td>
 </tr>
 }
 }
 </tbody>
 </table>
 </div>

 <!-- Pagination -->
 <div class="px-4 py-3 glass-subcard border-t border-slate-200 flex items-center justify-between">
 <span class="text-xs text-slate-600 font-medium">
 Página {{ page() + 1 }} de {{ totalPages() > 0 ? totalPages() : 1 }}
 </span>

 <div class="flex items-center gap-1">
 <button
 type="button"
 (click)="changePage(page() - 1)"
 [disabled]="page() <= 0 || loading()"
 class="px-2.5 py-1 text-xs rounded-lg border border-slate-300 text-slate-700 font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors">
 Anterior
 </button>
 <button
 type="button"
 (click)="changePage(page() + 1)"
 [disabled]="page() >= totalPages() - 1 || loading()"
 class="px-2.5 py-1 text-xs rounded-lg border border-slate-300 text-slate-700 font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors">
 Siguiente
 </button>
 </div>
 </div>
 </div>

 <!-- Detail Modal -->
 @if (selectedLog()) {
 <div class="fixed inset-0 lg-backdrop z-[80] flex items-center justify-center p-4 ">
 <div class="glass-modal modal-enter rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
 <div class="flex items-center justify-between pb-3 border-b border-slate-200">
 <div>
 <h3 class="text-base font-bold text-slate-900">Detalle del Registro de Auditoría</h3>
 <p class="text-xs text-slate-500">Registro inmutable verificado por la plataforma</p>
 </div>
 <button
 type="button"
 (click)="closeDetails()"
 class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
 <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
 </svg>
 </button>
 </div>

 <div class="space-y-4 text-xs">
 <!-- Descripción Semántica Central de Producto -->
 <div class="p-4 rounded-xl bg-sky-50 border border-sky-200 flex items-start gap-3">
 <div class="p-2 bg-sky-100 text-sky-800 rounded-lg shrink-0 mt-0.5">
 <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
 </svg>
 </div>
 <div>
 <span class="block text-[11px] font-bold uppercase tracking-wider text-sky-800">Operación Realizada</span>
 <p class="text-sm font-bold text-sky-950 mt-0.5">{{ getSemanticText(selectedLog()) }}</p>
 </div>
 </div>

 <!-- Actor & Org section -->
 <div class="glass-subcard p-4 rounded-xl grid grid-cols-1 md:grid-cols-2 gap-3 text-slate-700">
 <div>
 <span class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">Datos del Actor</span>
 <p class="font-semibold text-slate-900 text-sm">{{ selectedLog()?.actorFullName || selectedLog()?.usernameSnapshot }}</p>
 <p class="text-slate-600">{{ selectedLog()?.actorEmail || 'Sin correo registrado' }}</p>
 <p class="text-[11px] text-slate-500 font-mono mt-0.5">Usuario: {{ selectedLog()?.usernameSnapshot }} (ID: {{ selectedLog()?.userId || 'N/A' }})</p>
 @if (selectedLog()?.actorRoles) {
 <p class="text-[11px] text-sky-800 font-medium mt-1">Roles: {{ selectedLog()?.actorRoles }}</p>
 }
 </div>

 <div>
 <span class="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">Empresa</span>
 <p class="font-semibold text-slate-900 text-sm">{{ selectedLog()?.organizationName || 'Sin empresa asociada' }}</p>
 @if (selectedLog()?.organizationCode) {
 <p class="text-slate-600 font-mono">Código: {{ selectedLog()?.organizationCode }}</p>
 }
 <div class="mt-2 pt-2 border-t border-slate-200">
 <span class="text-slate-500">Resultado: </span>
 <span class="font-bold text-slate-900">{{ getResultLabel(selectedLog()?.result) }}</span>
 </div>
 </div>
 </div>

 <!-- Operation Info -->
 <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 glass-card p-3.5 rounded-xl text-slate-700">
 <div>
 <span class="block font-semibold text-slate-500 text-[11px]">Acción realizada</span>
 <p class="font-bold text-slate-900">{{ getActionLabel(selectedLog()?.action) }}</p>
 <p class="text-[10px] font-mono text-slate-400">{{ selectedLog()?.action }}</p>
 </div>
 <div>
 <span class="block font-semibold text-slate-500 text-[11px]">Módulo</span>
 <p class="font-bold text-slate-900">{{ getModuleLabel(selectedLog()?.module) }}</p>
 <p class="text-[10px] font-mono text-slate-400">{{ selectedLog()?.module }}</p>
 </div>
 <div>
 <span class="block font-semibold text-slate-500 text-[11px]">Registro afectado</span>
 <p class="font-bold text-slate-900">{{ getEntityLabel(selectedLog()) }}</p>
 </div>
 <div>
 <span class="block font-semibold text-slate-500 text-[11px]">Fecha y hora</span>
 <p class="font-mono text-slate-800">{{ selectedLog()?.createdAt | date:'yyyy-MM-dd HH:mm:ss' }}</p>
 </div>
 <div>
 <span class="block font-semibold text-slate-500 text-[11px]">Dirección IP</span>
 <p class="font-mono text-slate-800">{{ selectedLog()?.ipAddress || '127.0.0.1' }}</p>
 </div>
 <div>
 <span class="block font-semibold text-slate-500 text-[11px]">Ruta / Método</span>
 <p class="font-mono text-slate-800 truncate" [title]="(selectedLog()?.requestMethod || 'POST') + ' ' + (selectedLog()?.requestPath || '-')">
 {{ selectedLog()?.requestMethod || 'API' }} {{ selectedLog()?.requestPath || '-' }}
 </p>
 </div>
 </div>

 <!-- Changes diff before/after or Created Summary -->
 @if (isCreateSelected()) {
 <div>
 <span class="block font-bold text-slate-800 mb-2">Datos principales registrados</span>
 @if (selectedCreatedSummary().length > 0) {
 <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 glass-subcard p-3.5 rounded-xl ">
 @for (item of selectedCreatedSummary(); track item.field) {
 <div class="p-2.5 glass-card rounded-lg shadow-2xs">
 <span class="block text-[11px] text-slate-500 font-medium">{{ item.label }}</span>
 <span class="text-xs font-semibold text-slate-900 break-words">{{ item.value }}</span>
 </div>
 }
 </div>
 } @else {
 <div class="p-3.5 rounded-xl glass-subcard text-slate-600 text-center">
 Registro creado exitosamente sin atributos adicionales.
 </div>
 }
 </div>
 } @else {
 <div>
 <span class="block font-bold text-slate-800 mb-2">Cambios registrados (Antes / Después)</span>
 @if (selectedDiffEntries().length > 0) {
 <div class=" rounded-xl overflow-hidden glass-card ">
 <table class="glass-table w-full text-left text-xs">
 <thead class="bg-slate-100 border-b text-[11px] font-bold text-slate-700">
 <tr>
 <th class="px-3 py-2 w-1/3">Propiedad modificada</th>
 <th class="px-3 py-2 w-1/3 text-rose-800 bg-rose-50/50">Valor anterior</th>
 <th class="px-3 py-2 w-1/3 text-emerald-800 bg-emerald-50/50">Nuevo valor</th>
 </tr>
 </thead>
 <tbody class="divide-y divide-slate-100">
 @for (diff of selectedDiffEntries(); track diff.field) {
 <tr class="hover:">
 <td class="px-3 py-2 font-medium text-slate-800">
 {{ diff.label }}
 <span class="block text-[10px] text-slate-400 font-mono">{{ diff.field }}</span>
 </td>
 <td class="px-3 py-2 font-mono text-[11px] text-rose-700 bg-rose-50/30 break-all">
 {{ diff.before }}
 </td>
 <td class="px-3 py-2 font-mono text-[11px] text-emerald-700 bg-emerald-50/30 break-all">
 {{ diff.after }}
 </td>
 </tr>
 }
 </tbody>
 </table>
 </div>
 } @else {
 <div class="p-4 rounded-xl glass-subcard text-slate-600 text-center">
 No hay modificaciones de campos registradas para este evento.
 </div>
 }
 </div>
 }

 <!-- Browser / User Agent -->
 <div>
 <span class="block font-semibold text-slate-700 mb-1">Navegador / Dispositivo (User Agent)</span>
 <p class="font-mono text-[11px] glass-subcard p-2.5 rounded-lg border border-slate-200 text-slate-700 break-words">
 {{ selectedLog()?.userAgent || 'No especificado' }}
 </p>
 </div>

 <!-- Sanitized technical details (secondary) -->
 <div>
 <details class="text-xs text-slate-500">
 <summary class="cursor-pointer font-semibold hover:text-slate-800">Ver metadata técnica JSON (soporte)</summary>
 <pre class="mt-2 font-mono text-[11px] bg-slate-900 text-emerald-400 p-3 rounded-lg overflow-x-auto max-h-40 border border-slate-800">{{ selectedLog()?.details | json }}</pre>
 </details>
 </div>
 </div>

 <div class="pt-3 border-t border-slate-200 flex justify-end">
 <button
 type="button"
 (click)="closeDetails()"
 class="px-5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors">
 Cerrar
 </button>
 </div>
 </div>
 </div>
 }
 </div>
 `
})
export class AuditLogsComponent implements OnInit {
 private readonly auditLogSvc = inject(AuditLogService);
 private readonly tenantSvc = inject(TenantService);
 private readonly toast = inject(ToastService);

 logs = signal<AuditLogEntry[]>([]);
 totalElements = signal(0);
 totalPages = signal(0);
 page = signal(0);
 size = signal(20);
 loading = signal(false);

 searchQuery = '';
 filterModule = '';
 filterAction = '';
 filterResult = '';

 selectedLog = signal<AuditLogEntry | null>(null);
 selectedDiffEntries = signal<FormattedDiffEntry[]>([]);
 isCreateSelected = signal(false);
 selectedCreatedSummary = signal<CreatedSummaryEntry[]>([]);
 exportingCsv = signal(false);
 exportingJson = signal(false);

 ngOnInit(): void {
 this.loadLogs();
 }

 loadLogs(): void {
 this.loading.set(true);
 const filter: AuditLogFilter = {
 search: this.searchQuery.trim() || undefined,
 module: this.filterModule || undefined,
 action: this.filterAction.trim() || undefined,
 result: this.filterResult || undefined,
 page: this.page(),
 size: this.size(),
 };

 this.auditLogSvc.getTenantAuditLogs(filter).subscribe({
 next: (resp) => {
 this.logs.set(resp.content || []);
 this.totalElements.set(resp.totalElements || 0);
 this.totalPages.set(resp.totalPages || 0);
 this.loading.set(false);
 },
 error: () => {
 this.loading.set(false);
 this.toast.error('Error al cargar la bitácora de auditoría');
 }
 });
 }

 applyFilters(): void {
 this.page.set(0);
 this.loadLogs();
 }

 resetFilters(): void {
 this.searchQuery = '';
 this.filterModule = '';
 this.filterAction = '';
 this.filterResult = '';
 this.page.set(0);
 this.loadLogs();
 }

 changePage(newPage: number): void {
 this.page.set(newPage);
 this.loadLogs();
 }

 viewDetails(log: AuditLogEntry): void {
 this.selectedLog.set(log);
 const isCreate = isCreateAction(log);
 this.isCreateSelected.set(isCreate);
 if (isCreate) {
 this.selectedCreatedSummary.set(extractCreatedSummary(log));
 this.selectedDiffEntries.set([]);
 } else {
 this.selectedCreatedSummary.set([]);
 this.selectedDiffEntries.set(extractDiffEntries(log));
 }
 }

 closeDetails(): void {
 this.selectedLog.set(null);
 this.isCreateSelected.set(false);
 this.selectedCreatedSummary.set([]);
 this.selectedDiffEntries.set([]);
 }

 getSemanticText(log?: AuditLogEntry | null): string {
 return log ? getSemanticDescription(log) : '';
 }

 getModuleLabel(code?: string): string {
 return translateModule(code);
 }

 getActionLabel(code?: string): string {
 return translateAction(code);
 }

 getResultLabel(code?: string): string {
 return translateResult(code);
 }

 getEntityLabel(log?: AuditLogEntry | null): string {
 return log ? formatEntityAffected(log) : '-';
 }

 exportCsv(): void {
 this.exportingCsv.set(true);
 const filter: AuditLogFilter = {
 search: this.searchQuery.trim() || undefined,
 module: this.filterModule || undefined,
 action: this.filterAction.trim() || undefined,
 result: this.filterResult || undefined,
 };

 this.auditLogSvc.exportTenantAuditLogs(filter).subscribe({
 next: (blob: Blob) => {
 const url = window.URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
 document.body.appendChild(a);
 a.click();
 document.body.removeChild(a);
 window.URL.revokeObjectURL(url);
 this.exportingCsv.set(false);
 this.toast.success('Bitácora exportada exitosamente');
 },
 error: () => {
 this.exportingCsv.set(false);
 this.toast.error('Error al exportar la bitácora en CSV');
 }
 });
 }

 exportTenantJson(): void {
 this.exportingJson.set(true);
 this.tenantSvc.exportTenantData().subscribe({
 next: (blob: any) => {
 const url = window.URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = `tenant-export-${new Date().toISOString().slice(0, 10)}.json`;
 document.body.appendChild(a);
 a.click();
 document.body.removeChild(a);
 window.URL.revokeObjectURL(url);
 this.exportingJson.set(false);
 this.toast.success('Exportación completa generada con éxito');
 },
 error: () => {
 this.exportingJson.set(false);
 this.toast.error('Error al exportar los datos de la empresa');
 }
 });
 }
}
