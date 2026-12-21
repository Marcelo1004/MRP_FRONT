import { Component, ElementRef, ViewChild, AfterViewInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfirmService, ConfirmVariant } from './confirm.service';

/**
 * Fase B (B6): modal de confirmación reutilizable.
 * Variantes normal / warning / danger. Overlay blur moderado,
 * radius 16px, sombra suave, responsive (casi full width en móvil).
 */
@Component({
 selector: 'app-confirm-modal',
 standalone: true,
 imports: [CommonModule],
 template: `
 @if (service.state(); as state) {
 <div
 class="modal-overlay lg-backdrop !z-[1250] items-center"
 (keydown.escape)="cancel()"
 (keydown.tab)="trapFocus($event)">
 <div
 #panel
 role="alertdialog"
 aria-modal="true"
 aria-labelledby="confirm-modal-title"
 aria-describedby="confirm-modal-message"
 class="confirm-panel glass-modal max-w-md modal-enter">
 <div class="flex items-start gap-4 px-6 pt-6">
 <!-- Icono según variante -->
 <div class="confirm-icon shrink-0" [ngClass]="'confirm-icon-' + (state.variant || 'normal')" aria-hidden="true">
 @switch (state.variant) {
 @case ('danger') {
 <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
 </svg>
 }
 @case ('warning') {
 <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3m0 3h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
 </svg>
 }
 @default {
 <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
 </svg>
 }
 }
 </div>
 <div class="min-w-0 flex-1">
 <h2 id="confirm-modal-title" class="text-base font-semibold text-slate-900 leading-snug">
 {{ state.title }}
 </h2>
 <p id="confirm-modal-message" class="mt-2 text-sm text-slate-600 break-words leading-relaxed">
 {{ state.message }}
 </p>
 </div>
 </div>

 <div class="px-6 py-5 mt-4 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
 <button
 type="button"
 class="btn btn-secondary w-full sm:w-auto"
 (click)="cancel()">
 {{ state.cancelText || 'Cancelar' }}
 </button>
 <button
 #confirmBtn
 type="button"
 class="btn w-full sm:w-auto"
 [ngClass]="confirmBtnClass(state.variant)"
 (click)="accept()">
 {{ state.confirmText || 'Aceptar' }}
 </button>
 </div>
 </div>
 </div>
 }
 `,
 styles: [`
 .confirm-panel {
 background: var(--lg-float-bg);
 backdrop-filter: var(--lg-float-blur);
 -webkit-backdrop-filter: var(--lg-float-blur);
 border: 1px solid var(--lg-float-border);
 border-radius: 1.25rem;
 box-shadow: var(--lg-float-shadow);
 width: 100%;
 animation: confirm-in 160ms ease-out;
 }
 @keyframes confirm-in {
 from { opacity: 0; transform: translateY(8px) scale(0.98); }
 to { opacity: 1; transform: translateY(0) scale(1); }
 }
 .confirm-icon {
 display: flex;
 align-items: center;
 justify-content: center;
 width: 2.5rem;
 height: 2.5rem;
 border-radius: 12px;
 }
 .confirm-icon-normal { background: #eff6ff; color: var(--info); }
 .confirm-icon-warning { background: #fffbeb; color: var(--warning); }
 .confirm-icon-danger { background: #fef2f2; color: var(--danger); }
 @media (max-width: 430px) {
 .confirm-panel { max-width: calc(100vw - 1.5rem); }
 }
 `],
})
export class ConfirmModalComponent implements AfterViewInit {
 readonly service = inject(ConfirmService);

 @ViewChild('confirmBtn') private confirmBtn?: ElementRef<HTMLButtonElement>;
 @ViewChild('panel') private panel?: ElementRef<HTMLDivElement>;

 ngAfterViewInit(): void {
 // Foco inicial: Cancelar para variantes destructivas, Aceptar en el resto.
 setTimeout(() => {
 const variant = this.service.state()?.variant;
 const target = variant === 'danger' ? this.cancelButton() : this.confirmBtn?.nativeElement;
 target?.focus();
 });
 }

 accept(): void {
 this.service.state()?.resolve(true);
 }

 cancel(): void {
 this.service.state()?.resolve(false);
 }

 confirmBtnClass(variant?: ConfirmVariant): string {
 switch (variant) {
 case 'danger': return 'btn-danger';
 case 'warning': return 'btn-primary';
 default: return 'btn-primary';
 }
 }

 /** Tab atrapa el foco entre los botones del diálogo. */
 trapFocus(event: Event): void {
 const keyboard = event as KeyboardEvent;
 const focusables = this.panel?.nativeElement.querySelectorAll<HTMLButtonElement>('button');
 if (!focusables || focusables.length === 0) {
 return;
 }
 const first = focusables[0];
 const last = focusables[focusables.length - 1];
 const active = document.activeElement;

 if (keyboard.shiftKey && active === first) {
 event.preventDefault();
 last.focus();
 } else if (!keyboard.shiftKey && active === last) {
 event.preventDefault();
 first.focus();
 }
 }

 private cancelButton(): HTMLButtonElement | undefined {
 const buttons = this.panel?.nativeElement.querySelectorAll<HTMLButtonElement>('button');
 return buttons && buttons.length > 1 ? buttons[0] : undefined;
 }
}
