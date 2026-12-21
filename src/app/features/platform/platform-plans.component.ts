import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
 PlatformPlanService,
 PlatformPlan,
 CreatePlanRequest,
 UpdatePlanRequest,
 CreatePriceOptionRequest,
} from '../../core/services/platform-plan.service';
import { ToastService } from '../../shared/toast/toast.service';

interface FeatureItem {
 code: string;
 label: string;
 description: string;
}

@Component({
 selector: 'app-platform-plans',
 standalone: true,
 imports: [CommonModule, FormsModule],
 template: `
 <div class="space-y-6 page-enter">
 <!-- Header -->
 <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-950/70 p-6 rounded-2xl border border-slate-800 backdrop-blur-sm">
 <div>
 <div class="flex items-center gap-3">
 <div class="w-10 h-10 rounded-xl bg-sky-950 text-sky-400 border border-sky-800/60 flex items-center justify-center font-bold">
 <svg class="w-6 h-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
 </svg>
 </div>
 <div>
 <h1 class="text-xl font-bold text-white tracking-tight">Gestión de Suscripciones</h1>
 <p class="text-xs text-slate-400">Configuración comercial, límites de capacidad, módulos incluidos y precios dinámicos</p>
 </div>
 </div>
 </div>

 <button
 type="button"
 (click)="openCreateModal()"
 class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 shadow-lg shadow-sky-600/20 transition-all self-start sm:self-auto">
 <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
 </svg>
 <span>Nueva Suscripción / Plan</span>
 </button>
 </div>

 <!-- Plans Table -->
 <div class="bg-slate-950/60 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
 <div class="overflow-x-auto">
 <table class="glass-table w-full text-left text-xs text-slate-300">
 <thead class="bg-slate-900/80 border-b border-slate-800 text-[11px] font-bold text-slate-300 uppercase tracking-wider">
 <tr>
 <th class="px-4 py-3.5">Orden</th>
 <th class="px-4 py-3.5">Suscripción / Plan</th>
 <th class="px-4 py-3.5">Código Técnico</th>
 <th class="px-4 py-3.5">Límites de Capacidad</th>
 <th class="px-4 py-3.5">Módulos Clave</th>
 <th class="px-4 py-3.5">Opciones de Precio</th>
 <th class="px-4 py-3.5">Empresas</th>
 <th class="px-4 py-3.5">Estado</th>
 <th class="px-4 py-3.5 text-right">Acciones</th>
 </tr>
 </thead>
 <tbody class="divide-y divide-slate-800/60">
 @if (loading()) {
 <tr>
 <td colspan="9" class="text-center py-12 text-slate-500">
 <div class="inline-block animate-spin rounded-full h-6 w-6 border-2 border-sky-500 border-t-transparent mb-2"></div>
 <p>Cargando catálogo de planes...</p>
 </td>
 </tr>
 } @else if (plans().length === 0) {
 <tr>
 <td colspan="9" class="text-center py-12 text-slate-500">
 No hay planes registrados. Cree un nuevo plan para comenzar.
 </td>
 </tr>
 } @else {
 @for (plan of plans(); track plan.id) {
 <tr class="hover:bg-slate-900/40 transition-colors">
 <td class="px-4 py-3.5 font-mono text-slate-400">
 {{ plan.displayOrder }}
 </td>
 <td class="px-4 py-3.5">
 <div class="font-bold text-white text-sm">{{ plan.name }}</div>
 <div class="text-[11px] text-slate-400 truncate max-w-xs">{{ plan.description || 'Sin descripción' }}</div>
 </td>
 <td class="px-4 py-3.5 font-mono text-xs text-sky-400">
 {{ plan.code }}
 </td>
 <td class="px-4 py-3.5 space-y-0.5 text-[11px] text-slate-300">
 <div>Sucursales: <strong class="text-white">{{ plan.maxBranches }}</strong></div>
 <div>Almacenes: <strong class="text-white">{{ plan.maxWarehouses }}</strong></div>
 <div>Artículos: <strong class="text-white">{{ plan.unlimitedProducts ? 'Ilimitados' : plan.maxProducts }}</strong></div>
 <div>Proveedores: <strong class="text-white">{{ plan.unlimitedSuppliers ? 'Ilimitados' : plan.maxSuppliers }}</strong></div>
 <div>Usuarios internos: <strong class="text-white">{{ plan.unlimitedUsers ? 'Ilimitados' : plan.maxInternalUsers }}</strong></div>
 </td>
 <td class="px-4 py-3.5">
 <div class="flex flex-wrap gap-1 max-w-xs">
 @if (hasFeature(plan, 'CUSTOM_ROLES')) {
 <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-950 text-indigo-300 border border-indigo-800">
 Roles Personalizados
 </span>
 }
 @if (hasFeature(plan, 'REPORTS')) {
 <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800">
 Reportes
 </span>
 }
 @if (hasFeature(plan, 'TENANT_BACKUP_RESTORE')) {
 <span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-950 text-sky-300 border border-sky-800">
 Respaldos
 </span>
 }
 <span class="text-[10px] text-slate-400">
 ({{ (plan.enabledFeatures?.length || 0) }} módulos activos)
 </span>
 </div>
 </td>
 <td class="px-4 py-3.5">
 @if (plan.priceOptions && plan.priceOptions.length > 0) {
 <div class="space-y-1">
 @for (po of plan.priceOptions; track po.id) {
 <div class="text-[11px] flex items-center gap-1.5 font-mono">
 <span class="text-emerald-400 font-bold">&#36;{{ po.price }} {{ po.currency }}</span>
 <span class="text-slate-400">/ {{ po.periodQuantity }} {{ formatPeriodUnit(po.periodUnit, po.periodQuantity) }}</span>
 </div>
 }
 </div>
 } @else {
 <span class="text-[11px] text-slate-500 italic">Sin precios definidos</span>
 }
 </td>
 <td class="px-4 py-3.5 font-mono">
 <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-slate-800 text-slate-200">
 {{ plan.tenantCount }}
 </span>
 </td>
 <td class="px-4 py-3.5">
 <span
 class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
 [class.bg-emerald-950]="plan.isActive"
 [class.text-emerald-400]="plan.isActive"
 [class.border]="true"
 [class.border-emerald-800]="plan.isActive"
 [class.bg-slate-800]="!plan.isActive"
 [class.text-slate-400]="!plan.isActive"
 [class.border-slate-700]="!plan.isActive">
 {{ plan.isActive ? 'Activo' : 'Inactivo' }}
 </span>
 </td>
 <td class="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
 <button
 type="button"
 (click)="openEditModal(plan)"
 class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-sky-400 transition-colors">
 Editar
 </button>
 <button
 type="button"
 (click)="openAddPriceModal(plan)"
 class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-emerald-400 transition-colors">
 + Precio
 </button>
 <button
 type="button"
 (click)="toggleStatus(plan)"
 class="px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors"
 [class.bg-rose-950]="plan.isActive"
 [class.hover:bg-rose-900]="plan.isActive"
 [class.text-rose-400]="plan.isActive"
 [class.bg-emerald-950]="!plan.isActive"
 [class.hover:bg-emerald-900]="!plan.isActive"
 [class.text-emerald-400]="!plan.isActive">
 {{ plan.isActive ? 'Desactivar' : 'Activar' }}
 </button>
 </td>
 </tr>
 }
 }
 </tbody>
 </table>
 </div>
 </div>

 <!-- Plan Form Modal (Crear / Editar) -->
 @if (showPlanModal()) {
 <div class="fixed inset-0 lg-backdrop z-[80] flex items-center justify-center p-4 ">
 <div class="glass-modal modal-enter rounded-2xl border border-slate-700 max-w-3xl w-full p-6 space-y-5 text-slate-200 max-h-[90vh] overflow-y-auto">
 <div class="flex items-center justify-between pb-3 border-b border-slate-800">
 <h3 class="text-base font-bold text-white">
 {{ isEditing() ? 'Editar Suscripción / Plan: ' + editingPlan()?.name : 'Nueva Suscripción / Plan' }}
 </h3>
 <button
 type="button"
 (click)="closePlanModal()"
 class="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
 <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
 </svg>
 </button>
 </div>

 <form (ngSubmit)="savePlan()" class="space-y-5">
 <!-- General Fields -->
 <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div>
 <label class="block text-xs font-bold text-slate-300 mb-1">Nombre Comercial *</label>
 <input
 type="text"
 [(ngModel)]="formData.name"
 name="name"
 required
 placeholder="Ej: Plan Profesional, Plan PyME Plus..."
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
 </div>

 <div>
 <label class="block text-xs font-bold text-slate-300 mb-1">Código Técnico Seguro *</label>
 <input
 type="text"
 [(ngModel)]="formData.code"
 name="code"
 [disabled]="isEditing()"
 required
 placeholder="Ej: PROFESSIONAL, PYME_PLUS..."
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono" />
 </div>

 <div class="md:col-span-2">
 <label class="block text-xs font-bold text-slate-300 mb-1">Descripción Comercial</label>
 <textarea
 [(ngModel)]="formData.description"
 name="description"
 rows="2"
 placeholder="Descripción resumida para catálogo público y selector de planes..."
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-sky-500"></textarea>
 </div>

 <div>
 <label class="block text-xs font-bold text-slate-300 mb-1">Orden de Visualización</label>
 <input
 type="number"
 [(ngModel)]="formData.displayOrder"
 name="displayOrder"
 min="0"
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
 </div>
 </div>

 <!-- Limits Section -->
 <div class="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-4">
 <h4 class="text-xs font-bold uppercase tracking-wider text-sky-400">Límites de Capacidad Operativa</h4>
 
 <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
 <div>
 <label class="block text-xs font-semibold text-slate-300 mb-1">Sucursales *</label>
 <input
 type="number"
 [(ngModel)]="formData.maxBranches"
 name="maxBranches"
 min="1"
 required
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
 </div>

 <div>
 <label class="block text-xs font-semibold text-slate-300 mb-1">Almacenes *</label>
 <input
 type="number"
 [(ngModel)]="formData.maxWarehouses"
 name="maxWarehouses"
 min="1"
 required
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
 </div>

 <div>
 <label class="block text-xs font-semibold text-slate-300 mb-1">Artículos activos</label>
 <div class="space-y-1.5">
 <input
 type="number"
 [(ngModel)]="formData.maxProducts"
 name="maxProducts"
 [disabled]="formData.unlimitedProducts"
 min="1"
 placeholder="Ej: 100"
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-sky-500" />
 <label class="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
 <input
 type="checkbox"
 [(ngModel)]="formData.unlimitedProducts"
 name="unlimitedProducts"
 class="rounded bg-slate-900 border-slate-700 text-sky-600 focus:ring-0" />
 <span>Ilimitado</span>
 </label>
 </div>
 </div>

 <div>
 <label class="block text-xs font-semibold text-slate-300 mb-1">Proveedores activos</label>
 <div class="space-y-1.5">
 <input
 type="number"
 [(ngModel)]="formData.maxSuppliers"
 name="maxSuppliers"
 [disabled]="formData.unlimitedSuppliers"
 min="1"
 placeholder="Ej: 20"
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-sky-500" />
 <label class="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
 <input
 type="checkbox"
 [(ngModel)]="formData.unlimitedSuppliers"
 name="unlimitedSuppliers"
 class="rounded bg-slate-900 border-slate-700 text-sky-600 focus:ring-0" />
 <span>Ilimitado</span>
 </label>
 </div>
 </div>

 <div>
 <label class="block text-xs font-semibold text-slate-300 mb-1">Usuarios internos</label>
 <div class="space-y-1.5">
 <input
 type="number"
 [(ngModel)]="formData.maxInternalUsers"
 name="maxInternalUsers"
 [disabled]="formData.unlimitedUsers"
 min="1"
 placeholder="Ej: 25"
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-sky-500" />
 <label class="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
 <input
 type="checkbox"
 [(ngModel)]="formData.unlimitedUsers"
 name="unlimitedUsers"
 class="rounded bg-slate-900 border-slate-700 text-sky-600 focus:ring-0" />
 <span>Ilimitado</span>
 </label>
 </div>
 </div>
 </div>
 </div>

 <!-- Included Modules / Entitlements -->
 <div class="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3">
 <h4 class="text-xs font-bold uppercase tracking-wider text-sky-400">Módulos y Capacidades Incluidas</h4>
 <p class="text-xs text-slate-400">Seleccione los módulos comerciales que tendrá disponible cualquier empresa con este plan:</p>

 <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
 @for (feat of availableFeatures; track feat.code) {
 <label class="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-800 bg-slate-900/60 hover:bg-slate-900 cursor-pointer transition-colors">
 <input
 type="checkbox"
 [checked]="isFeatureSelected(feat.code)"
 (change)="toggleFeature(feat.code)"
 class="mt-0.5 rounded bg-slate-950 border-slate-700 text-sky-600 focus:ring-0" />
 <div>
 <span class="block text-xs font-bold text-slate-200">{{ feat.label }}</span>
 <span class="block text-[11px] text-slate-400">{{ feat.description }}</span>
 </div>
 </label>
 }
 </div>
 </div>

 <!-- Opciones de Tarifa y Duración Iniciales (solo al crear) -->
 @if (!isEditing()) {
 <div class="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3">
 <h4 class="text-xs font-bold uppercase tracking-wider text-emerald-400">Tarifa y Duración Inicial</h4>
 <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
 <div>
 <label class="block text-xs font-semibold text-slate-300 mb-1">Unidad de Período *</label>
 <select
 [(ngModel)]="formData.priceOption.periodUnit"
 name="initPeriodUnit"
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-sky-500">
 <option value="DAYS">Días</option>
 <option value="MONTHS">Meses</option>
 <option value="YEARS">Años</option>
 </select>
 </div>
 <div>
 <label class="block text-xs font-semibold text-slate-300 mb-1">Duración (Cantidad) *</label>
 <input
 type="number"
 [(ngModel)]="formData.priceOption.periodQuantity"
 name="initPeriodQty"
 min="1"
 required
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
 </div>
 <div>
 <label class="block text-xs font-semibold text-slate-300 mb-1">Precio (USD) *</label>
 <input
 type="number"
 [(ngModel)]="formData.priceOption.price"
 name="initPrice"
 min="0"
 step="0.01"
 [disabled]="formData.code.toUpperCase() === 'FREE'"
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white disabled:opacity-40 font-mono focus:outline-none focus:ring-2 focus:ring-sky-500" />
 @if (formData.code.toUpperCase() === 'FREE') {
 <p class="text-[10px] text-emerald-400 mt-1">El Plan Gratuito tiene tarifa obligatoria de $0.00 USD.</p>
 }
 </div>
 </div>
 </div>
 }

 <!-- Modal Actions -->
 <div class="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
 <button
 type="button"
 (click)="closePlanModal()"
 class="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors">
 Cancelar
 </button>
 <button
 type="submit"
 [disabled]="saving()"
 class="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 shadow-md transition-colors disabled:opacity-50 flex items-center gap-1.5">
 @if (saving()) {
 <div class="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
 <span>Guardando...</span>
 } @else {
 <span>{{ isEditing() ? 'Actualizar Plan' : 'Crear Plan' }}</span>
 }
 </button>
 </div>
 </form>
 </div>
 </div>
 }

 <!-- Add Price Option Modal -->
 @if (showPriceModal()) {
 <div class="fixed inset-0 lg-backdrop z-[80] flex items-center justify-center p-4 ">
 <div class="glass-modal modal-enter rounded-2xl border border-slate-700 max-w-md w-full p-6 space-y-4 text-slate-200">
 <div class="flex items-center justify-between pb-3 border-b border-slate-800">
 <div>
 <h3 class="text-base font-bold text-white">Agregar Opción de Precio</h3>
 <p class="text-xs text-sky-400 font-mono">{{ targetPlan()?.name }}</p>
 </div>
 <button
 type="button"
 (click)="closePriceModal()"
 class="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
 <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
 </svg>
 </button>
 </div>

 <form (ngSubmit)="savePriceOption()" class="space-y-4">
 <div>
 <label class="block text-xs font-semibold text-slate-300 mb-1">Unidad de Período *</label>
 <select
 [(ngModel)]="priceData.periodUnit"
 name="periodUnit"
 required
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-sky-500">
 <option value="DAYS">Días</option>
 <option value="MONTHS">Meses</option>
 <option value="YEARS">Años</option>
 </select>
 </div>

 <div>
 <label class="block text-xs font-semibold text-slate-300 mb-1">Cantidad de Período *</label>
 <input
 type="number"
 [(ngModel)]="priceData.periodQuantity"
 name="periodQuantity"
 min="1"
 required
 placeholder="Ej: 7, 15, 30, 1, 3, 12..."
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
 <p class="text-[11px] text-slate-400 mt-1">
 Ej: 7 con Días = 7 días; 1 con Meses = 1 mes; 1 con Años = 1 año.
 </p>
 </div>

 <div>
 <label class="block text-xs font-semibold text-slate-300 mb-1">Precio (USD) *</label>
 <input
 type="number"
 [(ngModel)]="priceData.price"
 name="price"
 min="0"
 step="0.01"
 required
 placeholder="0.00"
 class="w-full text-xs px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-mono" />
 </div>

 <div class="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
 <button
 type="button"
 (click)="closePriceModal()"
 class="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors">
 Cancelar
 </button>
 <button
 type="submit"
 [disabled]="savingPrice()"
 class="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-colors flex items-center gap-1.5">
 @if (savingPrice()) {
 <div class="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
 <span>Guardando...</span>
 } @else {
 <span>Guardar Opción de Precio</span>
 }
 </button>
 </div>
 </form>
 </div>
 </div>
 }
 </div>
 `
})
export class PlatformPlansComponent implements OnInit {
 private readonly planSvc = inject(PlatformPlanService);
 private readonly toast = inject(ToastService);

 plans = signal<PlatformPlan[]>([]);
 loading = signal(false);

 // Features catalog
 readonly availableFeatures: FeatureItem[] = [
 { code: 'ITEMS', label: 'Artículos', description: 'Catálogo de materias primas y productos' },
 { code: 'SUPPLIERS', label: 'Proveedores', description: 'Gestión y compras a proveedores' },
 { code: 'BOM', label: 'Lista de Materiales', description: 'Estructuras de producto y ensambles' },
 { code: 'MPS', label: 'Plan Maestro', description: 'Programación de producción' },
 { code: 'INVENTORY', label: 'Inventario', description: 'Stock, movimientos y transferencias' },
 { code: 'MRP', label: 'Plan MRP', description: 'Cálculo de requerimientos de materiales' },
 { code: 'CUSTOMER_ORDERS', label: 'Pedidos de Clientes', description: 'Recepción y despacho de pedidos' },
 { code: 'BRANCHES', label: 'Sucursales', description: 'Gestión multisede de la empresa' },
 { code: 'WAREHOUSES', label: 'Almacenes', description: 'Gestión de depósitos por sucursal' },
 { code: 'AUDIT_LOGS', label: 'Bitácora de Auditoría', description: 'Trazabilidad y eventos de seguridad' },
 { code: 'CUSTOM_ROLES', label: 'Roles Personalizados', description: 'Creación de roles y matriz de permisos granulares' },
 { code: 'REPORTS', label: 'Reportes Avanzados', description: 'Reportes ejecutivos de inventario y producción' },
 { code: 'TENANT_BACKUP_RESTORE', label: 'Respaldos y Restauración', description: 'Creación y restauración de copias de seguridad de la tienda' },
 ];

 // Plan modal
 showPlanModal = signal(false);
 isEditing = signal(false);
 editingPlan = signal<PlatformPlan | null>(null);
 saving = signal(false);

 formData = {
 code: '',
 name: '',
 description: '',
 displayOrder: 1,
 maxBranches: 1,
 maxWarehouses: 1,
 maxProducts: <number | null>10,
 unlimitedProducts: false,
 maxSuppliers: <number | null>10,
 unlimitedSuppliers: false,
 maxInternalUsers: <number | null>2,
 unlimitedUsers: false,
 enabledFeatures: <string[]>[],
 priceOption: {
 periodUnit: <'DAYS' | 'MONTHS' | 'YEARS'>'MONTHS',
 periodQuantity: 1,
 price: 0,
 currency: 'USD',
 },
 };

 // Price modal
 showPriceModal = signal(false);
 targetPlan = signal<PlatformPlan | null>(null);
 savingPrice = signal(false);
 priceData: CreatePriceOptionRequest = {
 periodUnit: 'MONTHS',
 periodQuantity: 1,
 price: 0,
 currency: 'USD',
 };

 ngOnInit(): void {
 this.loadPlans();
 }

 loadPlans(): void {
 this.loading.set(true);
 this.planSvc.getPlans().subscribe({
 next: (list) => {
 this.plans.set(list);
 this.loading.set(false);
 },
 error: () => {
 this.loading.set(false);
 this.toast.error('Error al cargar catálogo de planes');
 }
 });
 }

 hasFeature(plan: PlatformPlan, code: string): boolean {
 return (plan.enabledFeatures || []).includes(code);
 }

 isFeatureSelected(code: string): boolean {
 return this.formData.enabledFeatures.includes(code);
 }

 toggleFeature(code: string): void {
 if (this.formData.enabledFeatures.includes(code)) {
 this.formData.enabledFeatures = this.formData.enabledFeatures.filter(c => c !== code);
 } else {
 this.formData.enabledFeatures = [...this.formData.enabledFeatures, code];
 }
 }

 formatPeriodUnit(unit: string, qty: number): string {
 if (unit === 'DAYS') return qty === 1 ? 'día' : 'días';
 if (unit === 'MONTHS') return qty === 1 ? 'mes' : 'meses';
 if (unit === 'YEARS') return qty === 1 ? 'año' : 'años';
 return unit.toLowerCase();
 }

 openCreateModal(): void {
 this.isEditing.set(false);
 this.editingPlan.set(null);
 this.formData = {
 code: '',
 name: '',
 description: '',
 displayOrder: (this.plans().length + 1) * 10,
 maxBranches: 1,
 maxWarehouses: 1,
 maxProducts: 20,
 unlimitedProducts: false,
 maxSuppliers: 10,
 unlimitedSuppliers: false,
 maxInternalUsers: 5,
 unlimitedUsers: false,
 enabledFeatures: ['ITEMS', 'SUPPLIERS', 'BOM', 'MPS', 'INVENTORY', 'MRP', 'CUSTOMER_ORDERS', 'BRANCHES', 'WAREHOUSES', 'AUDIT_LOGS'],
 priceOption: {
 periodUnit: 'MONTHS',
 periodQuantity: 1,
 price: 0,
 currency: 'USD',
 },
 };
 this.showPlanModal.set(true);
 }

 openEditModal(plan: PlatformPlan): void {
 this.isEditing.set(true);
 this.editingPlan.set(plan);
 this.formData = {
 code: plan.code,
 name: plan.name,
 description: plan.description || '',
 displayOrder: plan.displayOrder,
 maxBranches: plan.maxBranches,
 maxWarehouses: plan.maxWarehouses,
 maxProducts: plan.maxProducts,
 unlimitedProducts: plan.unlimitedProducts,
 maxSuppliers: plan.maxSuppliers,
 unlimitedSuppliers: plan.unlimitedSuppliers,
 maxInternalUsers: plan.maxInternalUsers,
 unlimitedUsers: plan.unlimitedUsers,
 enabledFeatures: [...(plan.enabledFeatures || [])],
 priceOption: {
 periodUnit: 'MONTHS',
 periodQuantity: 1,
 price: 0,
 currency: 'USD',
 },
 };
 this.showPlanModal.set(true);
 }

 closePlanModal(): void {
 this.showPlanModal.set(false);
 this.editingPlan.set(null);
 }

 savePlan(): void {
 if (!this.formData.name || !this.formData.code) {
 this.toast.error('Complete el nombre y código del plan');
 return;
 }

 this.saving.set(true);

 if (this.isEditing() && this.editingPlan()) {
 const updateReq: UpdatePlanRequest = {
 name: this.formData.name.trim(),
 description: this.formData.description.trim() || undefined,
 displayOrder: this.formData.displayOrder,
 maxBranches: this.formData.maxBranches,
 maxWarehouses: this.formData.maxWarehouses,
 maxProducts: this.formData.unlimitedProducts ? null : this.formData.maxProducts,
 unlimitedProducts: this.formData.unlimitedProducts,
 maxSuppliers: this.formData.unlimitedSuppliers ? null : this.formData.maxSuppliers,
 unlimitedSuppliers: this.formData.unlimitedSuppliers,
 maxInternalUsers: this.formData.unlimitedUsers ? null : this.formData.maxInternalUsers,
 unlimitedUsers: this.formData.unlimitedUsers,
 enabledFeatures: this.formData.enabledFeatures,
 };

 this.planSvc.updatePlan(this.editingPlan()!.id, updateReq).subscribe({
 next: () => {
 this.saving.set(false);
 this.toast.success('Plan actualizado exitosamente');
 this.closePlanModal();
 this.loadPlans();
 },
 error: (err) => {
 this.saving.set(false);
 this.toast.error(err?.error?.message || 'Error al actualizar el plan');
 }
 });
 } else {
 const isFree = this.formData.code.trim().toUpperCase() === 'FREE';
 const initialPrice = isFree ? 0 : Number(this.formData.priceOption.price || 0);

 const createReq: CreatePlanRequest = {
 code: this.formData.code.trim().toUpperCase(),
 name: this.formData.name.trim(),
 description: this.formData.description.trim() || undefined,
 displayOrder: this.formData.displayOrder,
 maxBranches: this.formData.maxBranches,
 maxWarehouses: this.formData.maxWarehouses,
 maxProducts: this.formData.unlimitedProducts ? null : this.formData.maxProducts,
 unlimitedProducts: this.formData.unlimitedProducts,
 maxSuppliers: this.formData.unlimitedSuppliers ? null : this.formData.maxSuppliers,
 unlimitedSuppliers: this.formData.unlimitedSuppliers,
 maxInternalUsers: this.formData.unlimitedUsers ? null : this.formData.maxInternalUsers,
 unlimitedUsers: this.formData.unlimitedUsers,
 enabledFeatures: this.formData.enabledFeatures,
 priceOptions: [
 {
 periodUnit: this.formData.priceOption.periodUnit,
 periodQuantity: Number(this.formData.priceOption.periodQuantity || 1),
 price: initialPrice,
 currency: 'USD',
 active: true
 }
 ]
 };

 this.planSvc.createPlan(createReq).subscribe({
 next: () => {
 this.saving.set(false);
 this.toast.success('Plan creado exitosamente');
 this.closePlanModal();
 this.loadPlans();
 },
 error: (err) => {
 this.saving.set(false);
 this.toast.error(err?.error?.message || 'Error al crear el plan');
 }
 });
 }
 }

 toggleStatus(plan: PlatformPlan): void {
 this.planSvc.togglePlanStatus(plan.id).subscribe({
 next: (updated) => {
 this.toast.success(`Plan ${updated.name} ${updated.isActive ? 'activado' : 'desactivado'}`);
 this.loadPlans();
 },
 error: () => {
 this.toast.error('Error al cambiar estado del plan');
 }
 });
 }

 openAddPriceModal(plan: PlatformPlan): void {
 this.targetPlan.set(plan);
 this.priceData = {
 periodUnit: 'MONTHS',
 periodQuantity: 1,
 price: 0,
 currency: 'USD',
 };
 this.showPriceModal.set(true);
 }

 closePriceModal(): void {
 this.showPriceModal.set(false);
 this.targetPlan.set(null);
 }

 savePriceOption(): void {
 if (!this.targetPlan()) return;
 this.savingPrice.set(true);

 this.planSvc.addPriceOption(this.targetPlan()!.id, this.priceData).subscribe({
 next: () => {
 this.savingPrice.set(false);
 this.toast.success('Opción de precio agregada');
 this.closePriceModal();
 this.loadPlans();
 },
 error: (err) => {
 this.savingPrice.set(false);
 this.toast.error(err?.error?.message || 'Error al agregar opción de precio');
 }
 });
 }
}
