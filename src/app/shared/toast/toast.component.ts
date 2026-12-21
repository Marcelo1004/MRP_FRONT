import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Toast, ToastService } from './toast.service';

/**
 * Fase B (B4): toast global montado UNA sola vez en MainLayout.
 * Accesible (aria-live), cierre manual, autocierre configurable,
 * apilamiento limitado (4), responsive, no bloquea la interfaz.
 * Sin librerías externas.
 */
@Component({
 selector: 'app-toast',
 standalone: true,
 imports: [CommonModule],
 template: `
 <div class="fixed top-4 right-4 z-[1100] flex flex-col gap-2 items-end pointer-events-none"
 data-testid="toast-container">
 @for (toast of toastService.toasts(); track toast.id) {
 <div
 class="toast animate-toast-in"
 [ngClass]="'toast-' + toast.type"
 [attr.role]="toast.type === 'error' ? 'alert' : 'status'"
 [attr.aria-live]="toast.type === 'error' ? 'assertive' : 'polite'">
 <!-- Icono -->
 <span class="shrink-0 mt-0.5" [ngClass]="iconClass(toast.type)" aria-hidden="true">
 @switch (toast.type) {
 @case ('success') {
 <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" />
 </svg>
 }
 @case ('error') {
 <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
 </svg>
 }
 @case ('warning') {
 <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3m0 3h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
 </svg>
 }
 @default {
 <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
 </svg>
 }
 }
 </span>

 <span class="flex-1 break-words leading-snug">{{ toast.message }}</span>

 <!-- Cierre manual -->
 <button
 type="button"
 (click)="toastService.dismiss(toast.id)"
 [attr.aria-label]="'Cerrar notificación: ' + toast.message"
 class="shrink-0 p-0.5 -m-0.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors">
 <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
 </svg>
 </button>
 </div>
 }
 </div>
 `,
 styles: [`
 .animate-toast-in { animation: toast-in 160ms ease-out; }
 @keyframes toast-in {
 from { opacity: 0; transform: translateX(12px); }
 to { opacity: 1; transform: translateX(0); }
 }
 @media (max-width: 430px) {
 :host .fixed { top: auto; bottom: 1rem; right: 0.75rem; left: 0.75rem; align-items: stretch; }
 }
 `],
})
export class ToastComponent {
 readonly toastService = inject(ToastService);

 iconClass(type: Toast['type']): string {
 switch (type) {
 case 'success': return 'text-emerald-600';
 case 'error': return 'text-red-600';
 case 'warning': return 'text-amber-600';
 default: return 'text-sky-700';
 }
 }
}
