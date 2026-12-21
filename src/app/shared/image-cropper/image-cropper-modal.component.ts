import { Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
 selector: 'app-image-cropper-modal',
 standalone: true,
 imports: [CommonModule, FormsModule],
 template: `
 <div class="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 lg-backdrop">
 <div class="glass-modal-panel glass-modal modal-enter max-w-xl w-full p-5 sm:p-6 text-white rounded-3xl shadow-2xl flex flex-col max-h-[92vh] space-y-4">
 <!-- Encabezado con Specular Top Highlight -->
 <div class="flex items-center justify-between pb-3 border-b border-white/10 shrink-0">
 <div>
 <div class="flex items-center gap-2">
 <span class="w-2 h-2 rounded-full bg-sky-400"></span>
 <h3 class="text-sm sm:text-base font-bold text-white tracking-tight">
 {{ title || (type === 'LOGO' ? 'Ajustar y Recortar Logotipo (1:1)' : 'Ajustar y Recortar Portada (16:5)') }}
 </h3>
 </div>
 <p class="text-xs text-slate-400 mt-0.5">
 {{ type === 'LOGO' ? 'Encuadra el logo dentro del marco cuadrado/circular.' : 'Encuadra la imagen panorámica de portada.' }}
 </p>
 </div>
 <button
 type="button"
 (click)="onCancel()"
 class="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-colors"
 title="Cerrar sin aplicar">
 <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
 </svg>
 </button>
 </div>

 <!-- Área de recorte interactiva (Canvas Frame) -->
 <div class="flex flex-col items-center justify-center bg-slate-950/80 p-3 sm:p-4 rounded-2xl border border-white/10 relative overflow-hidden select-none">
 <div
 #cropContainer
 class="relative overflow-hidden bg-slate-900 border-2 border-dashed border-sky-400/70 shadow-2xl flex items-center justify-center"
 [ngClass]="type === 'LOGO' ? 'w-64 h-64 sm:w-72 sm:h-72 rounded-2xl' : 'w-full h-40 sm:h-48 rounded-2xl'"
 (mousedown)="startDrag($event)"
 (touchstart)="startTouch($event)"
 (wheel)="onWheel($event)"
 style="cursor: grab; touch-action: none;">

 <!-- Guía circular superpuesta para Logotipos (1:1) -->
 @if (type === 'LOGO') {
 <div class="absolute inset-0 rounded-full border border-sky-400/50 pointer-events-none z-10 shadow-[0_0_0_9999px_rgba(15,23,42,0.55)]"></div>
 }

 <!-- Guía de regla de tercios para Portadas (16:5) -->
 @if (type === 'BANNER') {
 <div class="absolute inset-0 pointer-events-none z-10 grid grid-cols-3 grid-rows-2 border border-sky-400/30">
 <div class="border-r border-sky-400/15"></div>
 <div class="border-r border-sky-400/15"></div>
 <div></div>
 <div class="border-t border-sky-400/15 border-r border-sky-400/15"></div>
 <div class="border-t border-sky-400/15 border-r border-sky-400/15"></div>
 <div class="border-t border-sky-400/15"></div>
 </div>
 }

 <!-- Imagen interactiva montada con dimensionado relativo a contención -->
 <img
 #cropImage
 [src]="imageSrc"
 alt="Vista previa para recorte"
 (load)="onImageLoaded()"
 [style.width.px]="imageDisplayWidth()"
 [style.height.px]="imageDisplayHeight()"
 [style.transform]="transformStyle()"
 class="max-w-none pointer-events-none select-none origin-center will-change-transform" />
 </div>

 <div class="mt-2.5 text-[11px] text-slate-400 flex items-center gap-1.5 text-center">
 <svg class="w-3.5 h-3.5 text-sky-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
 </svg>
 <span>Arrastra para mover • Usa la rueda del ratón o el deslizador para acercar/alejar</span>
 </div>
 </div>

 <!-- Barra de herramientas: Zoom, Centrar, Fit, Reset -->
 <div class="space-y-2.5 bg-slate-900/60 p-3 sm:p-3.5 rounded-2xl border border-white/10">
 <div class="flex items-center justify-between text-xs font-semibold text-slate-300">
 <div class="flex items-center gap-2">
 <span class="text-slate-400">Escala de Zoom:</span>
 <span class="font-mono font-bold text-sky-400 bg-sky-950/80 px-2 py-0.5 rounded-md border border-sky-800/60 text-[11px]">
 {{ userZoom().toFixed(2) }}x
 </span>
 </div>

 <!-- Botones de Acción Rápida: Centrar, Ajustar a Contenedor, Restablecer -->
 <div class="flex items-center gap-1.5">
 <button
 type="button"
 (click)="fitToContainer()"
 class="px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:text-white bg-sky-950/60 hover:bg-sky-900/60 border border-sky-800/50 rounded-lg transition-colors flex items-center gap-1">
 <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
 </svg>
 <span>Ajustar</span>
 </button>
 <button
 type="button"
 (click)="centerImage()"
 class="px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 border border-white/10 rounded-lg transition-colors">
 Centrar
 </button>
 <button
 type="button"
 (click)="resetTransform()"
 class="px-2.5 py-1 text-[11px] font-semibold text-slate-400 hover:text-slate-200 bg-slate-800/60 hover:bg-slate-700/60 border border-white/10 rounded-lg transition-colors">
 Restablecer
 </button>
 </div>
 </div>

 <!-- Slider y botones paso a paso (-) y (+) -->
 <div class="flex items-center gap-2.5">
 <button
 type="button"
 (click)="stepZoom(-0.15)"
 class="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold flex items-center justify-center shrink-0 border border-white/10 transition-colors"
 title="Alejar zoom">
 −
 </button>
 <input
 type="range"
 min="0.8"
 max="3.5"
 step="0.05"
 [ngModel]="userZoom()"
 (ngModelChange)="onZoomChange($event)"
 class="w-full accent-sky-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg" />
 <button
 type="button"
 (click)="stepZoom(0.15)"
 class="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold flex items-center justify-center shrink-0 border border-white/10 transition-colors"
 title="Acercar zoom">
 +
 </button>
 </div>
 </div>

 <!-- Footer: Botones Cancelar / Confirmar Recorte -->
 <div class="pt-2 flex items-center justify-end gap-3 border-t border-white/10 shrink-0">
 <button
 type="button"
 (click)="onCancel()"
 class="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 border border-white/10 transition-colors">
 Cancelar
 </button>
 <button
 type="button"
 (click)="confirmCrop()"
 [disabled]="exporting()"
 class="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 active:scale-95 transition-all shadow-lg shadow-sky-600/30 disabled:opacity-50 flex items-center gap-2">
 @if (exporting()) {
 <div class="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent"></div>
 <span>Generando recorte...</span>
 } @else {
 <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
 </svg>
 <span>Aplicar y Guardar Recorte</span>
 }
 </button>
 </div>
 </div>
 </div>
 `,
 styles: [`
 .glass-modal-panel {
 background: rgba(15, 23, 42, 0.90);
 backdrop-filter: blur(28px) saturate(190%);
 -webkit-backdrop-filter: blur(28px) saturate(190%);
 box-shadow:
 inset 0 1px 0 rgba(255, 255, 255, 0.18),
 0 24px 60px -10px rgba(0, 0, 0, 0.70);
 }
 `]
})
export class ImageCropperModalComponent implements OnInit, OnDestroy {
 @Input({ required: true }) imageSrc!: string;
 @Input({ required: true }) type!: 'LOGO' | 'BANNER';
 @Input() title?: string;

 @Output() cropped = new EventEmitter<File>();
 @Output() cancelled = new EventEmitter<void>();

 @ViewChild('cropContainer') cropContainerRef!: ElementRef<HTMLDivElement>;
 @ViewChild('cropImage') cropImageRef!: ElementRef<HTMLImageElement>;

 readonly userZoom = signal<number>(1.0);
 readonly panX = signal<number>(0);
 readonly panY = signal<number>(0);
 readonly exporting = signal<boolean>(false);

 readonly imageDisplayWidth = signal<number>(0);
 readonly imageDisplayHeight = signal<number>(0);

 private naturalWidth = 0;
 private naturalHeight = 0;
 private baseFitScale = 1.0;

 private isDragging = false;
 private startMouseX = 0;
 private startMouseY = 0;
 private initialPanX = 0;
 private initialPanY = 0;

 private mouseMoveHandler = (e: MouseEvent) => this.onMouseMove(e);
 private mouseUpHandler = () => this.onMouseUp();
 private touchMoveHandler = (e: TouchEvent) => this.onTouchMove(e);
 private touchEndHandler = () => this.onTouchEnd();

 ngOnInit(): void {
 if (typeof window !== 'undefined') {
 window.addEventListener('mousemove', this.mouseMoveHandler);
 window.addEventListener('mouseup', this.mouseUpHandler);
 window.addEventListener('touchmove', this.touchMoveHandler, { passive: false });
 window.addEventListener('touchend', this.touchEndHandler);
 }
 }

 ngOnDestroy(): void {
 if (typeof window !== 'undefined') {
 window.removeEventListener('mousemove', this.mouseMoveHandler);
 window.removeEventListener('mouseup', this.mouseUpHandler);
 window.removeEventListener('touchmove', this.touchMoveHandler);
 window.removeEventListener('touchend', this.touchEndHandler);
 }
 }

 transformStyle(): string {
 return `translate(${this.panX()}px, ${this.panY()}px) scale(${this.userZoom()})`;
 }

 onImageLoaded(): void {
 const img = this.cropImageRef?.nativeElement;
 const container = this.cropContainerRef?.nativeElement;
 if (!img || !container) return;

 this.naturalWidth = img.naturalWidth || 800;
 this.naturalHeight = img.naturalHeight || 600;

 // Medir dimensiones visibles del contenedor de recorte
 const containerRect = container.getBoundingClientRect();
 const cW = containerRect.width || 280;
 const cH = containerRect.height || (this.type === 'LOGO' ? 280 : 160);

 // Calcular escala de ajuste inicial en modo "CONTAIN/FIT"
 // Esto garantiza que la imagen COMPLETA sea visible al abrir sin zoom forzado
 const scaleX = cW / this.naturalWidth;
 const scaleY = cH / this.naturalHeight;
 this.baseFitScale = Math.min(scaleX, scaleY);

 // Fijar ancho y alto base con proporción intacta
 this.imageDisplayWidth.set(Math.round(this.naturalWidth * this.baseFitScale));
 this.imageDisplayHeight.set(Math.round(this.naturalHeight * this.baseFitScale));

 // Iniciar con zoom 1.0 (ajuste perfecto) y centrado
 this.userZoom.set(1.0);
 this.centerImage();
 }

 fitToContainer(): void {
 this.userZoom.set(1.0);
 this.centerImage();
 }

 centerImage(): void {
 this.panX.set(0);
 this.panY.set(0);
 }

 resetTransform(): void {
 this.userZoom.set(1.0);
 this.centerImage();
 }

 stepZoom(delta: number): void {
 this.userZoom.update(z => Math.max(0.8, Math.min(3.5, Math.round((z + delta) * 100) / 100)));
 }

 onZoomChange(val: number): void {
 this.userZoom.set(Math.max(0.8, Math.min(3.5, val)));
 }

 onWheel(e: WheelEvent): void {
 e.preventDefault();
 const delta = e.deltaY < 0 ? 0.1 : -0.1;
 this.userZoom.update(z => Math.max(0.8, Math.min(3.5, Math.round((z + delta) * 100) / 100)));
 }

 startDrag(e: MouseEvent): void {
 e.preventDefault();
 this.isDragging = true;
 this.startMouseX = e.clientX;
 this.startMouseY = e.clientY;
 this.initialPanX = this.panX();
 this.initialPanY = this.panY();
 }

 private onMouseMove(e: MouseEvent): void {
 if (!this.isDragging) return;
 const dx = e.clientX - this.startMouseX;
 const dy = e.clientY - this.startMouseY;
 this.panX.set(this.initialPanX + dx);
 this.panY.set(this.initialPanY + dy);
 }

 private onMouseUp(): void {
 this.isDragging = false;
 }

 startTouch(e: TouchEvent): void {
 if (e.touches.length === 1) {
 this.isDragging = true;
 this.startMouseX = e.touches[0].clientX;
 this.startMouseY = e.touches[0].clientY;
 this.initialPanX = this.panX();
 this.initialPanY = this.panY();
 }
 }

 private onTouchMove(e: TouchEvent): void {
 if (!this.isDragging || e.touches.length !== 1) return;
 e.preventDefault();
 const dx = e.touches[0].clientX - this.startMouseX;
 const dy = e.touches[0].clientY - this.startMouseY;
 this.panX.set(this.initialPanX + dx);
 this.panY.set(this.initialPanY + dy);
 }

 private onTouchEnd(): void {
 this.isDragging = false;
 }

 onCancel(): void {
 this.cancelled.emit();
 }

 confirmCrop(): void {
 const container = this.cropContainerRef?.nativeElement;
 const img = this.cropImageRef?.nativeElement;
 if (!container || !img) {
 this.cancelled.emit();
 return;
 }

 this.exporting.set(true);

 try {
 // Dimensiones objetivo del recorte estándar SaaS
 // LOGO: 512x512 (1:1), BANNER: 1280x400 (16:5 / 3.2:1)
 const targetWidth = this.type === 'LOGO' ? 512 : 1280;
 const targetHeight = this.type === 'LOGO' ? 512 : 400;

 const canvas = document.createElement('canvas');
 canvas.width = targetWidth;
 canvas.height = targetHeight;
 const ctx = canvas.getContext('2d');

 if (!ctx) {
 throw new Error('No se pudo inicializar el contexto 2D del canvas');
 }

 // Medir rectángulos visuales en el viewport del navegador
 const containerRect = container.getBoundingClientRect();
 const imgRect = img.getBoundingClientRect();

 // Escala entre la ventana visible de recorte y la resolución del canvas de salida
 const scaleFactor = targetWidth / containerRect.width;

 // Calcular la posición y tamaño exacto de la imagen recortada en el canvas
 const drawX = (imgRect.left - containerRect.left) * scaleFactor;
 const drawY = (imgRect.top - containerRect.top) * scaleFactor;
 const drawW = imgRect.width * scaleFactor;
 const drawH = imgRect.height * scaleFactor;

 ctx.imageSmoothingEnabled = true;
 ctx.imageSmoothingQuality = 'high';
 ctx.drawImage(img, drawX, drawY, drawW, drawH);

 // Intentar exportar a WEBP primero (óptimo para web y bandwidth), con fallback a JPEG
 const mime = 'image/webp';
 canvas.toBlob((blob) => {
 this.exporting.set(false);
 if (blob) {
 const extension = blob.type.includes('webp') ? '.webp' : '.jpg';
 const fileName = `${this.type.toLowerCase()}_cropped_${Date.now()}${extension}`;
 const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });
 this.cropped.emit(file);
 } else {
 canvas.toBlob((jpegBlob) => {
 if (jpegBlob) {
 const file = new File([jpegBlob], `${this.type.toLowerCase()}_cropped_${Date.now()}.jpg`, { type: 'image/jpeg' });
 this.cropped.emit(file);
 } else {
 this.cancelled.emit();
 }
 }, 'image/jpeg', 0.92);
 }
 }, mime, 0.92);

 } catch (err) {
 this.exporting.set(false);
 this.cancelled.emit();
 }
 }
}
