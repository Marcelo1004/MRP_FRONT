import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
 selector: 'app-public-footer',
 standalone: true,
 imports: [CommonModule, RouterLink],
 template: `
 <footer class="mt-24 border-t border-slate-200/60 bg-white/40 backdrop-blur-md relative z-10">
 <div class="max-w-6xl mx-auto px-6 py-12 lg:px-8">
 <div class="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
 <div class="md:col-span-2 space-y-4">
 <div class="flex items-center gap-3">
 <div class="w-9 h-9 rounded-2xl bg-sky-800 flex items-center justify-center text-white shadow-sm">
 <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M6.429 9.75L2.25 12l4.179 2.25m0-4.5l5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0l4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0l-5.571 3-5.571-3"/>
 </svg>
 </div>
 <span class="text-base font-bold text-slate-900 tracking-tight">MRP Core Platform</span>
 </div>
 <p class="text-xs text-slate-500 max-w-sm leading-relaxed">
 Plataforma SaaS multitenant para la gestión integral de materiales, planificación MRP, órdenes de producción y catálogos comerciales.
 </p>
 </div>

 <div>
 <h4 class="text-xs font-bold uppercase tracking-wider text-slate-800 mb-3">Plataforma</h4>
 <ul class="space-y-2 text-xs text-slate-600">
 <li><a routerLink="/" class="hover:text-sky-800 transition-colors">Inicio</a></li>
 <li><a routerLink="/planes" class="hover:text-sky-800 transition-colors">Planes y Límites</a></li>
 <li><a routerLink="/negocios" class="hover:text-sky-800 transition-colors">Directorio de Negocios</a></li>
 <li><a routerLink="/registro-negocio" class="hover:text-sky-800 transition-colors">Registrar Negocio</a></li>
 </ul>
 </div>

 <div>
 <h4 class="text-xs font-bold uppercase tracking-wider text-slate-800 mb-3">Acceso Interno</h4>
 <ul class="space-y-2 text-xs text-slate-600">
 <li><a routerLink="/login" class="hover:text-sky-800 transition-colors">Iniciar Sesión</a></li>
 <li><span class="text-slate-400">Panel Operativo</span></li>
 <li><span class="text-slate-400">Mobile API</span></li>
 </ul>
 </div>
 </div>

 <div class="pt-8 border-t border-slate-200/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
 <p>© 2026 MRP Core SaaS. Todos los derechos reservados.</p>
 <p class="font-mono text-[11px]">SaaS Multi-Tenant Architecture • Version 2.0</p>
 </div>
 </div>
 </footer>
 `,
})
export class PublicFooterComponent {}
