import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { OrganizationService } from '../../../core/services/organization.service';
import { PlanEntitlementService } from '../../../core/services/plan-entitlement.service';
import { AuthService } from '../../../auth/auth.service';
import { OrganizationUsageResponse, ResourceUsage } from '../../../models/organization.models';
import { ToastService } from '../../../shared/toast/toast.service';

interface ExcessRow {
 resource: string;
 used: number;
 limit: number | string;
 excess: number;
 actionLabel: string;
 actionRoute: string;
}

@Component({
 selector: 'app-regularization',
 standalone: true,
 imports: [CommonModule, RouterLink],
 template: `
 <div class="max-w-5xl mx-auto space-y-6 py-6 px-4">
 <!-- Banner de Alerta Principal -->
 <div class="p-6 rounded-2xl bg-amber-950/40 border border-amber-600/40 backdrop-blur-sm shadow-xl">
 <div class="flex items-start gap-4">
 <div class="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
 <svg class="w-7 h-7" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
 </svg>
 </div>
 <div class="flex-1 space-y-2">
 <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
 <h1 class="text-xl font-bold text-white tracking-tight">Tu empresa requiere regularización</h1>
 <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-950 text-amber-300 border border-amber-700">
 RESTRICTED_BY_PLAN_LIMITS
 </span>
 </div>
 <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
 Tu suscripción venció o el uso actual supera los límites del plan vigente. Las operaciones productivas están temporalmente deshabilitadas hasta que renueves tu plan comercial o reduzcas los recursos excedidos desactivando elementos.
 </p>
 </div>
 </div>
 </div>

 <!-- Estado Comercial, Planes y Vencimiento -->
 <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
 <div class="p-5 rounded-2xl bg-slate-950/60 border border-slate-800">
 <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Plan Anterior</p>
 <p class="text-base font-bold text-slate-200 font-mono">{{ data()?.previousPlanName || data()?.previousPlanCode || 'Ninguno' }}</p>
 <p class="text-xs text-slate-500 mt-1 font-mono">{{ data()?.previousPlanCode || '—' }}</p>
 </div>

 <div class="p-5 rounded-2xl bg-slate-950/60 border border-slate-800">
 <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Plan Actual (Vigente)</p>
 <p class="text-base font-bold text-white font-mono">{{ data()?.plan?.name || data()?.plan?.code || 'Plan Fallback' }}</p>
 <p class="text-xs text-sky-400 mt-1 font-mono">{{ data()?.plan?.code }}</p>
 </div>

 <div class="p-5 rounded-2xl bg-slate-950/60 border border-slate-800">
 <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Fecha de Vencimiento</p>
 <p class="text-sm font-bold text-white font-mono">
 {{ data()?.subscriptionExpiresAt ? (data()?.subscriptionExpiresAt | date:'dd/MM/yyyy HH:mm') : 'Sin expiración / Vencida' }}
 </p>
 <p class="text-xs text-amber-400 mt-1">{{ data()?.subscriptionStatus === 'EXPIRED' ? 'Suscripción Vencida' : (data()?.subscriptionStatus || 'Estado activo') }}</p>
 </div>

 <div class="p-5 rounded-2xl bg-slate-950/60 border border-slate-800 flex flex-col justify-between">
 <div>
 <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Estado de Cumplimiento</p>
 <div class="flex items-center gap-2 mt-1">
 <span class="w-2.5 h-2.5 rounded-full" [class.bg-amber-400]="isRestricted()" [class.bg-emerald-400]="!isRestricted()"></span>
 <p class="text-xs font-bold text-white font-mono">{{ data()?.complianceStatus || 'RESTRICTED_BY_PLAN_LIMITS' }}</p>
 </div>
 </div>
 <div class="mt-3">
 <a
 routerLink="/organization"
 class="w-full inline-flex items-center justify-center px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 shadow-md transition-all">
 Mejorar / Renovar Plan
 </a>
 </div>
 </div>
 </div>

 <!-- Tabla de Excesos de Capacidad -->
 <div class="bg-slate-950/60 rounded-2xl border border-slate-800 overflow-hidden shadow-sm space-y-3 p-5">
 <div class="flex items-center justify-between pb-3 border-b border-slate-800">
 <div>
 <h2 class="text-sm font-bold text-white tracking-tight">Recursos y Límites de Capacidad</h2>
 <p class="text-xs text-slate-400">Verifique el consumo activo vs el límite del plan actual. Debe reducir los excesos o contratar un plan superior.</p>
 </div>
 <button
 type="button"
 (click)="verifyCompliance()"
 [disabled]="loading()"
 class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-300 hover:text-white bg-slate-900 border border-slate-700 hover:border-slate-600 transition-colors disabled:opacity-50">
 @if (loading()) {
 <div class="w-3 h-3 rounded-full border border-sky-400 border-t-transparent animate-spin"></div>
 } @else {
 <svg class="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
 </svg>
 }
 <span>Recalcular Límites</span>
 </button>
 </div>

 <div class="overflow-x-auto">
 <table class="glass-table w-full text-left text-xs text-slate-300">
 <thead class="bg-slate-900/80 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
 <tr>
 <th class="px-4 py-3">Recurso</th>
 <th class="px-4 py-3">En uso (Activos)</th>
 <th class="px-4 py-3">Permitido</th>
 <th class="px-4 py-3">Estado / Exceso</th>
 <th class="px-4 py-3 text-right">Acción de Remediación</th>
 </tr>
 </thead>
 <tbody class="divide-y divide-slate-800/60">
 @for (row of excessRows(); track row.resource) {
 <tr [class.bg-amber-950/20]="row.excess > 0">
 <td class="px-4 py-3 font-semibold text-white">
 {{ row.resource }}
 </td>
 <td class="px-4 py-3 font-mono">
 {{ row.used }}
 </td>
 <td class="px-4 py-3 font-mono">
 {{ row.limit }}
 </td>
 <td class="px-4 py-3">
 @if (row.excess > 0) {
 <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950 text-amber-300 border border-amber-700">
 Exceso: {{ row.excess }} (Reducir)
 </span>
 } @else {
 <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-slate-900 text-slate-400 border border-slate-800">
 Dentro de límite
 </span>
 }
 </td>
 <td class="px-4 py-3 text-right">
 <a
 [routerLink]="row.actionRoute"
 class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-400 hover:text-white bg-sky-950/60 hover:bg-sky-900/80 border border-sky-800/60 transition-colors">
 <span>{{ row.actionLabel }}</span>
 <svg class="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
 </svg>
 </a>
 </td>
 </tr>
 }
 </tbody>
 </table>
 </div>
 </div>

 <!-- Incompatibilidad de Roles Personalizados (Si aplica) -->
 @if (customRolesViolation()) {
 <div class="p-5 rounded-2xl bg-amber-950/30 border border-amber-700/50 space-y-2">
 <div class="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wider">
 <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
 </svg>
 <span>Violación: Roles Personalizados Incompatibles (CUSTOM_ROLE_ASSIGNMENTS_NOT_ALLOWED)</span>
 </div>
 <p class="text-xs text-slate-300">
 El plan actual no incluye la funcionalidad de <strong>Roles Personalizados</strong>, pero aún existen usuarios asignados a roles no base. Los roles y permisos permanecen congelados y no otorgan acceso. Para regularizar, debe reasignar dichos usuarios a roles base autorizados o contratar un plan con soporte de roles personalizados.
 </p>
 <div class="pt-2">
 <a
 routerLink="/users"
 class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-200 bg-amber-950 hover:bg-amber-900 border border-amber-700 transition-colors">
 <span>Reasignar Usuarios a Roles Base</span>
 <svg class="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
 </svg>
 </a>
 </div>
 </div>
 }

 <!-- Acciones de Recuperación -->
 <div class="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-2xl bg-slate-950/60 border border-slate-800">
 <div>
 <p class="text-xs text-slate-300 font-semibold">¿Ya redujo los excesos o contrató un plan superior?</p>
 <p class="text-[11px] text-slate-400">Haga clic en verificar para recalcular el estado y recuperar la operación normal de la empresa.</p>
 </div>
 <div class="flex items-center gap-3">
 <button
 type="button"
 (click)="verifyCompliance()"
 [disabled]="loading()"
 class="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 shadow-md transition-colors disabled:opacity-50">
 Verificar y Restaurar Operación
 </button>
 </div>
 </div>
 </div>
 `
})
export class RegularizationComponent implements OnInit {
 private readonly orgSvc = inject(OrganizationService);
 private readonly entitlements = inject(PlanEntitlementService);
 private readonly auth = inject(AuthService);
 private readonly router = inject(Router);
 private readonly toast = inject(ToastService);

 data = signal<OrganizationUsageResponse | null>(null);
 loading = signal(false);

 isRestricted = computed(() => {
 return this.data()?.complianceStatus === 'RESTRICTED_BY_PLAN_LIMITS' ||
 this.entitlements.complianceStatus() === 'RESTRICTED_BY_PLAN_LIMITS';
 });

 customRolesViolation = computed(() => {
 const d = this.data();
 if (!d) return false;
 return (d.usersWithCustomRolesCount ?? 0) > 0 && !(d.enabledFeatures || []).includes('CUSTOM_ROLES');
 });

 excessRows = computed<ExcessRow[]>(() => {
 const d = this.data();
 if (!d) return [];
 const u = d.usage;
 const rows: ExcessRow[] = [];

 // Sucursales
 const branchLimit = u.branches.limit ?? 1;
 const branchExcess = Math.max(0, u.branches.used - branchLimit);
 rows.push({
 resource: 'Sucursales activas',
 used: u.branches.used,
 limit: branchLimit,
 excess: branchExcess,
 actionLabel: 'Gestionar Sucursales',
 actionRoute: '/branches',
 });

 // Almacenes
 const whLimit = u.warehouses.limit ?? 1;
 const whExcess = Math.max(0, u.warehouses.used - whLimit);
 rows.push({
 resource: 'Almacenes activos',
 used: u.warehouses.used,
 limit: whLimit,
 excess: whExcess,
 actionLabel: 'Gestionar Almacenes',
 actionRoute: '/branches',
 });

 // Artículos
 const prodLimit = u.products.unlimited ? 'Ilimitado' : (u.products.limit ?? 10);
 const prodExcess = u.products.unlimited ? 0 : Math.max(0, u.products.used - (u.products.limit ?? 0));
 rows.push({
 resource: 'Artículos activos',
 used: u.products.used,
 limit: prodLimit,
 excess: prodExcess,
 actionLabel: 'Desactivar Artículos',
 actionRoute: '/items',
 });

 // Proveedores
 if (u.suppliers) {
 const supLimit = u.suppliers.unlimited ? 'Ilimitado' : (u.suppliers.limit ?? 5);
 const supExcess = u.suppliers.unlimited ? 0 : Math.max(0, u.suppliers.used - (u.suppliers.limit ?? 0));
 rows.push({
 resource: 'Proveedores activos',
 used: u.suppliers.used,
 limit: supLimit,
 excess: supExcess,
 actionLabel: 'Desactivar Proveedores',
 actionRoute: '/suppliers',
 });
 }

 // Usuarios
 if (u.users) {
 const userLimit = u.users.unlimited ? 'Ilimitado' : (u.users.limit ?? 2);
 const userExcess = u.users.unlimited ? 0 : Math.max(0, u.users.used - (u.users.limit ?? 0));
 rows.push({
 resource: 'Usuarios internos activos',
 used: u.users.used,
 limit: userLimit,
 excess: userExcess,
 actionLabel: 'Desactivar Usuarios',
 actionRoute: '/users',
 });
 }

 return rows;
 });

 ngOnInit(): void {
 this.loadData();
 }

 loadData(): void {
 this.loading.set(true);
 this.orgSvc.getCurrent().subscribe({
 next: (resp) => {
 this.data.set(resp);
 this.loading.set(false);
 },
 error: () => {
 this.loading.set(false);
 this.toast.error('Error al consultar estado de límites y regularización');
 }
 });
 }

 verifyCompliance(): void {
 this.loading.set(true);
 this.orgSvc.getCurrent().subscribe({
 next: (resp) => {
 this.data.set(resp);
 this.entitlements.refreshEntitlements();
 this.loading.set(false);
 if (resp.complianceStatus === 'COMPLIANT') {
 this.toast.success('¡Felicitaciones! La empresa cumple con los límites del plan. Operaciones normales restauradas.');
 this.router.navigate(['/items']);
 } else {
 this.toast.warning('Aún existen recursos que exceden los límites o roles incompatibles.');
 }
 },
 error: () => {
 this.loading.set(false);
 this.toast.error('Error al verificar cumplimiento');
 }
 });
 }
}
