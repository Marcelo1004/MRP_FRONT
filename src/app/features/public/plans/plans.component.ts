import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PublicPlanService } from '../../../core/services/public-plan.service';
import { PublicPlan } from '../../../models/public.models';

@Component({
 selector: 'app-public-plans',
 standalone: true,
 imports: [CommonModule, RouterLink],
 template: `
 <div class="space-y-16">
 <div class="text-center space-y-3 max-w-2xl mx-auto pt-2 scroll-mt-28">
 <div class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full glass-card dark:bg-slate-800/80 backdrop-blur-md border border-white/80 dark:border-slate-700/80 text-xs font-semibold text-sky-800 dark:text-sky-300">
 Transparencia y Escala
 </div>
 <h1 class="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">Planes y Límites del Sistema</h1>
 <p class="text-sm text-slate-500 dark:text-slate-300">Conoce los cupos de sucursales, almacenes y catálogo activo que ofrece cada nivel de servicio.</p>
 </div>

 @if (loading()) {
 <div class="p-12 text-center text-slate-400 glass-card">
 <div class="inline-block animate-spin rounded-full h-8 w-8 border-4 border-slate-200 border-t-sky-800 mb-3"></div>
 <p class="text-xs">Cargando planes disponibles...</p>
 </div>
 } @else {
 <div class="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
 @for (plan of plans(); track plan.code) {
 <div
 class="glass-card p-8 flex flex-col justify-between relative overflow-hidden"
 [class.border-sky-500]="plan.code === 'PROFESSIONAL'"
 [class.shadow-xl]="plan.code === 'PROFESSIONAL'">

 @if (plan.code === 'PROFESSIONAL') {
 <div class="absolute top-4 right-4 px-3 py-1 rounded-full bg-sky-800 text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
 Recomendado
 </div>
 }

 <div class="space-y-6 page-enter">
 <div>
 <span class="text-xs font-mono font-bold text-sky-800 dark:text-sky-300 tracking-wider uppercase block">{{ plan.code }}</span>
 <h3 class="text-2xl font-black text-slate-900 dark:text-white mt-1">{{ plan.name }}</h3>
 <p class="text-xs text-slate-400 mt-1">Límites aplicados por organización</p>
 </div>

 <div class="space-y-3 text-xs text-slate-600 dark:text-slate-300 pt-3 border-t border-slate-200/50 dark:border-slate-700/50">
 <div class="flex items-center gap-3">
 <div class="w-5 h-5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold text-xs shrink-0">✓</div>
 <span>Hasta <strong>{{ plan.maxBranches }}</strong> {{ plan.maxBranches === 1 ? 'sucursal' : 'sucursales' }}</span>
 </div>
 <div class="flex items-center gap-3">
 <div class="w-5 h-5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold text-xs shrink-0">✓</div>
 <span>Hasta <strong>{{ plan.maxWarehouses }}</strong> {{ plan.maxWarehouses === 1 ? 'almacén' : 'almacenes' }}</span>
 </div>
 <div class="flex items-center gap-3">
 <div class="w-5 h-5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold text-xs shrink-0">✓</div>
 @if (plan.unlimitedProducts) {
 <span class="text-emerald-700 dark:text-emerald-400 font-bold">Catálogo de productos ilimitado</span>
 } @else {
 <span>Hasta <strong>{{ plan.maxProducts }}</strong> productos activos</span>
 }
 </div>
 <div class="flex items-center gap-3">
 <div class="w-5 h-5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold text-xs shrink-0">✓</div>
 <span>Directorio público y catálogo web</span>
 </div>
 <div class="flex items-center gap-3">
 <div class="w-5 h-5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold text-xs shrink-0">✓</div>
 <span>Planificación algorítmica MRP y MPS</span>
 </div>
 </div>
 </div>

 <div class="pt-8">
 <a
 [routerLink]="['/register']"
 [queryParams]="{ plan: plan.code }"
 class="w-full py-3.5 text-xs font-bold text-center block rounded-full transition-all duration-200"
 [class.glass-btn-primary]="plan.code === 'PROFESSIONAL'"
 [class.glass-btn-secondary]="plan.code !== 'PROFESSIONAL'">
 Seleccionar este plan
 </a>
 </div>
 </div>
 }
 </div>
 }

 <!-- Información Importante sobre Límites -->
 <div class="glass-card p-6 sm:p-8 max-w-3xl mx-auto space-y-4 text-xs text-slate-600 leading-relaxed">
 <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
 <svg class="w-4 h-4 text-sky-800" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
 </svg>
 Garantía y Enforcement en Servidor
 </h3>
 <p>
 Los límites son aplicados estrictamente por la capa de negocio transaccional del backend (<code class="text-sky-800 font-mono">PlanLimitService</code>).
 Al registrar tu negocio se crea de forma automática tu <strong>Sucursal Principal</strong>, la cual cuenta dentro del cupo disponible.
 </p>
 </div>
 </div>
 `,
})
export class PlansComponent implements OnInit {
 private readonly planService = inject(PublicPlanService);

 protected readonly plans = signal<PublicPlan[]>([]);
 protected readonly loading = signal(true);

 ngOnInit(): void {
 this.planService.getPlans().subscribe({
 next: (data) => {
 this.plans.set(data);
 this.loading.set(false);
 },
 error: () => this.loading.set(false),
 });
 }
}
