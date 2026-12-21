import { Component, ElementRef, ViewChild, AfterViewInit, inject, OnDestroy } from '@angular/core';
import { ErrorModalService } from './error-modal.service';

/**
 * Fase B (B5): modal de error reutilizable.
 * Icono + título + mensaje + detalles opcionales + botón Aceptar.
 * Glass sutil, radius 16px, shadow suave, overlay blur moderado, responsive.
 * En móvil casi ancho completo, sin overflow horizontal.
 * role="alertdialog", Escape cierra, foco inicial en Aceptar.
 */
@Component({
 selector: 'app-error-modal',
 standalone: true,
 template: `
 @if (service.data(); as data) {
 <div
 class="modal-overlay lg-backdrop !z-[1200]"
 (click)="onOverlayClick($event)"
 (keydown.escape)="service.close()">
 <div
 #panel
 role="alertdialog"
 aria-modal="true"
 aria-labelledby="error-modal-title"
 aria-describedby="error-modal-message"
 class="error-panel glass-modal max-w-md modal-enter">
 <!-- Icono + contenido -->
 <div class="flex items-start gap-4 px-6 pt-6">
 <div class="error-icon shrink-0" aria-hidden="true">
 <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
 </svg>
 </div>
 <div class="min-w-0 flex-1">
 <h2 id="error-modal-title" class="text-base font-semibold text-slate-900 leading-snug">
 {{ data.title }}
 </h2>
 <p id="error-modal-message" class="mt-2 text-sm text-slate-600 break-words leading-relaxed">
 {{ data.message }}
 </p>
 @if (data.details?.length) {
 <ul class="mt-3 space-y-1 border-t border-slate-200 pt-3">
 @for (detail of data.details; track $index) {
 <li class="text-xs text-slate-500 flex items-start gap-1.5">
 <span class="text-slate-400 mt-0.5" aria-hidden="true">•</span>
 <span class="break-words">{{ detail }}</span>
 </li>
 }
 </ul>
 }
 </div>
 </div>

 <!-- Footer -->
 <div class="px-6 py-5 mt-4 flex justify-end">
 <button
 #acceptBtn
 type="button"
 class="btn btn-primary min-w-[7rem]"
 (click)="service.close()">
 Aceptar
 </button>
 </div>
 </div>
 </div>
 }
 `,
 styles: [`
 .error-panel {
 background: var(--lg-float-bg);
 backdrop-filter: var(--lg-float-blur);
 -webkit-backdrop-filter: var(--lg-float-blur);
 border: 1px solid var(--lg-float-border);
 border-radius: 1.25rem;
 box-shadow: var(--lg-float-shadow);
 width: 100%;
 animation: error-in 160ms ease-out;
 }
 @keyframes error-in {
 from { opacity: 0; transform: translateY(8px) scale(0.98); }
 to { opacity: 1; transform: translateY(0) scale(1); }
 }
 .error-icon {
 display: flex;
 align-items: center;
 justify-content: center;
 width: 2.75rem;
 height: 2.75rem;
 border-radius: 12px;
 background: #fef2f2;
 color: var(--danger);
 }
 @media (max-width: 430px) {
 .error-panel { max-width: calc(100vw - 1.5rem); }
 }
 `],
})
export class ErrorModalComponent implements AfterViewInit, OnDestroy {
 readonly service = inject(ErrorModalService);

 @ViewChild('acceptBtn') private acceptBtn?: ElementRef<HTMLButtonElement>;

 private lastTrigger: Element | null = null;

 ngAfterViewInit(): void {
 this.lastTrigger = document.activeElement;
 // Foco inicial en Aceptar (accesibilidad)
 setTimeout(() => this.acceptBtn?.nativeElement.focus());
 }

 ngOnDestroy(): void {
 this.restoreFocus();
 }

 onOverlayClick(event: MouseEvent): void {
 if (event.target === event.currentTarget) {
 // El clic en el overlay NO cierra errores: exige acción explícita Aceptar/Escape.
 return;
 }
 }

 close(): void {
 this.service.close();
 }

 private restoreFocus(): void {
 if (this.lastTrigger && typeof (this.lastTrigger as HTMLElement).focus === 'function') {
 (this.lastTrigger as HTMLElement).focus();
 }
 }
}
