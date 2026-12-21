import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TenantBackupService, TenantBackupItem } from '../../core/services/tenant-backup.service';
import { PlanEntitlementService } from '../../core/services/plan-entitlement.service';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
 selector: 'app-tenant-backups',
 standalone: true,
 imports: [CommonModule, FormsModule],
 template: `
 <div class="space-y-6 page-enter">
 <!-- Encabezado -->
 <div class="glass-card p-6 sm:p-8 rounded-3xl dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
 <div>
 <div class="flex items-center gap-3">
 <div class="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-400 border border-sky-200 dark:border-sky-800/60 flex items-center justify-center font-bold">
 <svg class="w-6 h-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
 </svg>
 </div>
 <div>
 <h1 class="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Copias de Seguridad y Respaldo</h1>
 <p class="text-xs text-slate-600 dark:text-slate-400">Instantáneas lógicas independientes y restauración segura de tu tienda</p>
 </div>
 </div>
 </div>

 <button
 type="button"
 (click)="createBackup()"
 [disabled]="creating()"
 class="glass-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 shadow-lg shadow-sky-600/20 transition-all self-start sm:self-auto disabled:opacity-50">
 @if (creating()) {
 <div class="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent"></div>
 <span>Generando respaldo...</span>
 } @else {
 <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
 </svg>
 <span>+ Generar Respaldo Manual</span>
 }
 </button>
 </div>

 <!-- Tabla de Respaldos de la Tienda (Columnas: Archivo | Origen | Tamaño | Fecha | Estado | Acciones) -->
 <div class="glass-card rounded-3xl dark:border-slate-800 overflow-hidden ">
 <div class="overflow-x-auto">
 <table class="glass-table w-full text-left text-xs text-slate-700 dark:text-slate-300">
 <thead class=" dark:bg-slate-900/80 border-b dark:border-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
 <tr>
 <th class="px-4 py-3.5">Archivo</th>
 <th class="px-4 py-3.5">Origen</th>
 <th class="px-4 py-3.5">Tamaño</th>
 <th class="px-4 py-3.5">Fecha</th>
 <th class="px-4 py-3.5">Estado</th>
 <th class="px-4 py-3.5 text-right">Acciones</th>
 </tr>
 </thead>
 <tbody class="divide-y divide-slate-100 dark:divide-slate-800/60">
 @if (loading()) {
 <tr>
 <td colspan="6" class="text-center py-12 text-slate-500">
 <div class="inline-block animate-spin rounded-full h-6 w-6 border-2 border-sky-500 border-t-transparent mb-2"></div>
 <p>Cargando historial de respaldos...</p>
 </td>
 </tr>
 } @else if (backups().length === 0) {
 <tr>
 <td colspan="6" class="text-center py-12 text-slate-500">
 No hay copias de seguridad registradas para esta tienda. Haga clic en «+ Generar Respaldo Manual».
 </td>
 </tr>
 } @else {
 @for (backup of backups(); track backup.id) {
 <tr class="hover: dark:hover:bg-slate-900/40 transition-colors">
 <td class="px-4 py-3.5">
 <div class="font-bold text-slate-900 dark:text-white font-mono text-xs">{{ backup.filename }}</div>
 <div class="text-[10px] text-slate-500 dark:text-slate-400">Solicitado por: {{ backup.requestedBy }}</div>
 </td>
 <td class="px-4 py-3.5">
 <span
 class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 border"
 [ngClass]="getOriginBadgeClass(backup.type)">
 {{ getOriginLabel(backup.type) }}
 </span>
 </td>
 <td class="px-4 py-3.5 font-mono text-slate-700 dark:text-slate-300">
 {{ formatBytes(backup.sizeBytes) }}
 </td>
 <td class="px-4 py-3.5 text-slate-600 dark:text-slate-400">
 {{ backup.createdAt | date:'dd/MM/yyyy HH:mm:ss' }}
 </td>
 <td class="px-4 py-3.5">
 <span
 class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border"
 [class.bg-emerald-50]="backup.status === 'COMPLETED'"
 [class.text-emerald-800]="backup.status === 'COMPLETED'"
 [class.border-emerald-300]="backup.status === 'COMPLETED'"
 [class.dark:bg-emerald-950]="backup.status === 'COMPLETED'"
 [class.dark:text-emerald-400]="backup.status === 'COMPLETED'"
 [class.dark:border-emerald-800]="backup.status === 'COMPLETED'"
 [class.bg-rose-50]="backup.status === 'FAILED'"
 [class.text-rose-800]="backup.status === 'FAILED'"
 [class.border-rose-300]="backup.status === 'FAILED'"
 [class.dark:bg-rose-950]="backup.status === 'FAILED'"
 [class.dark:text-rose-400]="backup.status === 'FAILED'"
 [class.dark:border-rose-800]="backup.status === 'FAILED'">
 {{ backup.status === 'COMPLETED' ? 'Completado' : (backup.status === 'FAILED' ? 'Fallido' : backup.status) }}
 </span>
 </td>
 <td class="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
 <button
 type="button"
 (click)="downloadBackup(backup)"
 class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-sky-400 dark:border-slate-700 transition-colors"
 title="Descargar archivo ZIP">
 Descargar
 </button>
 <button
 type="button"
 (click)="openDetailsModal(backup)"
 class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-slate-700 transition-colors"
 title="Ver detalles técnicos y checksum">
 Detalles
 </button>
 <button
 type="button"
 (click)="openRestoreModal(backup)"
 class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950/80 dark:hover:bg-rose-900 dark:text-rose-300 dark:border-rose-800/60 transition-colors">
 Restaurar
 </button>
 </td>
 </tr>
 }
 }
 </tbody>
 </table>
 </div>
 </div>

 <!-- Modal de Detalles del Respaldo (Checksum SHA-256 y metadata) -->
 @if (showDetailsModal() && detailsBackup()) {
 <div class="fixed inset-0 lg-backdrop z-[80] flex items-center justify-center p-4 ">
 <div class="glass-modal modal-enter dark:glass-modal modal-enter rounded-3xl dark:border-slate-700 max-w-lg w-full p-6 space-y-4 text-slate-800 dark:text-slate-200 shadow-2xl">
 <div class="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
 <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
 <svg class="w-5 h-5 text-sky-600 dark:text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 Detalles del Respaldo
 </h3>
 <button (click)="closeDetailsModal()" class="text-slate-400 hover:text-slate-700 dark:hover:text-white text-sm">✕</button>
 </div>

 <div class="space-y-3 text-xs">
 <div>
 <span class="text-slate-500 dark:text-slate-400 block text-[11px] font-medium">Nombre de archivo:</span>
 <span class="font-mono text-slate-900 dark:text-white font-semibold">{{ detailsBackup()?.filename }}</span>
 </div>
 <div class="grid grid-cols-2 gap-3">
 <div>
 <span class="text-slate-500 dark:text-slate-400 block text-[11px] font-medium">Origen:</span>
 <span class="text-slate-900 dark:text-white font-semibold">{{ getOriginLabel(detailsBackup()?.type) }}</span>
 </div>
 <div>
 <span class="text-slate-500 dark:text-slate-400 block text-[11px] font-medium">Tamaño:</span>
 <span class="font-mono text-slate-900 dark:text-white">{{ formatBytes(detailsBackup()?.sizeBytes) }}</span>
 </div>
 <div>
 <span class="text-slate-500 dark:text-slate-400 block text-[11px] font-medium">Fecha de creación:</span>
 <span class="text-slate-900 dark:text-white">{{ detailsBackup()?.createdAt | date:'dd/MM/yyyy HH:mm:ss' }}</span>
 </div>
 <div>
 <span class="text-slate-500 dark:text-slate-400 block text-[11px] font-medium">Solicitado por:</span>
 <span class="text-slate-900 dark:text-white">{{ detailsBackup()?.requestedBy }}</span>
 </div>
 </div>

 <!-- Checksum SHA-256 Protegido -->
 <div class="pt-2 border-t border-slate-200 dark:border-slate-800">
 <span class="text-slate-500 dark:text-slate-400 block text-[11px] font-medium mb-1">Integridad Checksum SHA-256:</span>
 <div class="p-2.5 rounded-xl glass-subcard dark:bg-slate-950 dark:border-slate-800 font-mono text-[11px] text-sky-800 dark:text-sky-400 break-all select-all">
 {{ detailsBackup()?.checksumSha256 || 'No registrado' }}
 </div>
 </div>

 <div>
 <span class="text-slate-500 dark:text-slate-400 block text-[11px] font-medium mb-1">UUID Identificador:</span>
 <span class="font-mono text-slate-600 dark:text-slate-300 text-[11px]">{{ detailsBackup()?.uuid }}</span>
 </div>
 </div>

 <div class="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
 <button
 type="button"
 (click)="closeDetailsModal()"
 class="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white transition-colors">
 Cerrar
 </button>
 </div>
 </div>
 </div>
 }

 <!-- Modal de Confirmación de Restauración -->
 @if (showRestoreModal() && targetBackup()) {
 <div class="fixed inset-0 lg-backdrop z-[80] flex items-center justify-center p-4 ">
 <div class="glass-modal modal-enter dark:glass-modal modal-enter rounded-3xl border border-rose-300 dark:border-rose-800/80 max-w-lg w-full p-6 space-y-4 text-slate-800 dark:text-slate-200 shadow-2xl">
 <div class="flex items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
 <div class="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center justify-center shrink-0">
 <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
 </svg>
 </div>
 <div>
 <h3 class="text-base font-bold text-slate-900 dark:text-white">Confirmar Restauración de Tienda</h3>
 <p class="text-xs text-rose-600 dark:text-rose-400 font-mono">{{ targetBackup()?.filename }}</p>
 </div>
 </div>

 <div class="space-y-3.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
 <!-- Resumen Claro del Punto Temporal a Restaurar -->
 <div class="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 space-y-1.5">
 <div class="text-slate-900 dark:text-white font-bold text-sm">
 Se restaurará el estado de la tienda al {{ targetBackup()?.createdAt | date:'dd/MM/yyyy HH:mm' }}
 </div>
 <div class="text-rose-700 dark:text-rose-300 text-xs font-semibold">
 Los cambios posteriores serán revertidos.
 </div>
 </div>

 <div class="p-3.5 rounded-xl glass-subcard dark:bg-slate-950 dark:border-slate-800 space-y-1.5 text-[11px]">
 <div class="flex justify-between"><span class="text-slate-500 dark:text-slate-400">Tipo de Respaldo:</span> <span class="font-bold text-slate-900 dark:text-white">{{ getOriginLabel(targetBackup()?.type) }}</span></div>
 <div class="flex justify-between"><span class="text-slate-500 dark:text-slate-400">Fecha exacta:</span> <span class="font-mono text-slate-700 dark:text-slate-200">{{ targetBackup()?.createdAt | date:'dd/MM/yyyy HH:mm:ss' }}</span></div>
 <div class="flex justify-between"><span class="text-slate-500 dark:text-slate-400">Tamaño del paquete:</span> <span class="font-mono text-slate-700 dark:text-slate-200">{{ formatBytes(targetBackup()?.sizeBytes) }}</span></div>
 <div class="flex justify-between"><span class="text-slate-500 dark:text-slate-400">Respaldo preventivo:</span> <span class="text-emerald-700 dark:text-emerald-400 font-semibold">Se generará 1 backup previo (PRE_RESTORE)</span></div>
 </div>

 <div>
 <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
 Para confirmar, escriba la palabra <strong class="text-rose-600 dark:text-rose-400 font-mono">RESTORE</strong>:
 </label>
 <input
 type="text"
 [(ngModel)]="restoreConfirmationText"
 placeholder="RESTORE"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-rose-500 placeholder-slate-400" />
 </div>
 </div>

 <div class="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
 <button
 type="button"
 (click)="closeRestoreModal()"
 class="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors">
 Cancelar
 </button>
 <button
 type="button"
 (click)="confirmRestore()"
 [disabled]="restoreConfirmationText !== 'RESTORE' || restoring()"
 class="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 transition-colors disabled:opacity-40 flex items-center gap-1.5 shadow-lg shadow-rose-950/40">
 @if (restoring()) {
 <div class="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent"></div>
 <span>Restaurando tienda...</span>
 } @else {
 <span>Restaurar Tienda</span>
 }
 </button>
 </div>
 </div>
 </div>
 }

 <!-- Overlay de Progreso Durante Restauración -->
 @if (restoring()) {
 <div class="fixed inset-0 z-[100] flex flex-col items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in">
 <div class="glass-modal modal-enter border border-sky-500/50 rounded-2xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
 <div class="w-12 h-12 rounded-full border-4 border-sky-500 border-t-transparent animate-spin mx-auto"></div>
 <div>
 <h4 class="text-white font-bold text-base">Restaurando información de la tienda...</h4>
 <p class="text-xs text-slate-400 mt-1">Reconciliando inventario, artículos, recetas, pedidos y planes. Por favor espere.</p>
 </div>
 </div>
 </div>
 }
 </div>
 `
})
export class TenantBackupsComponent implements OnInit {
 private readonly backupSvc = inject(TenantBackupService);
 readonly entitlementSvc = inject(PlanEntitlementService);
 private readonly toast = inject(ToastService);

 backups = signal<TenantBackupItem[]>([]);
 loading = signal(false);
 creating = signal(false);
 restoring = signal(false);

 showRestoreModal = signal(false);
 showDetailsModal = signal(false);
 targetBackup = signal<TenantBackupItem | null>(null);
 detailsBackup = signal<TenantBackupItem | null>(null);
 restoreConfirmationText = '';

 hasBackupEntitlement = computed(() => this.entitlementSvc.hasFeature('TENANT_BACKUP_RESTORE'));

 ngOnInit(): void {
 this.entitlementSvc.refreshEntitlements();
 if (this.hasBackupEntitlement()) {
 this.loadBackups();
 }
 }

 loadBackups(): void {
 this.loading.set(true);
 this.backupSvc.getBackups(0, 50).subscribe({
 next: (page) => {
 this.backups.set(page.content || []);
 this.loading.set(false);
 },
 error: () => {
 this.loading.set(false);
 this.toast.error('Error al cargar historial de respaldos');
 }
 });
 }

 createBackup(): void {
 this.creating.set(true);
 this.backupSvc.createBackup().subscribe({
 next: (b) => {
 this.creating.set(false);
 this.toast.success(`Copia de seguridad manual creada: ${b.filename}`);
 this.loadBackups();
 },
 error: (err) => {
 this.creating.set(false);
 this.toast.error(err?.error?.message || 'Error al generar la copia de seguridad');
 }
 });
 }

 downloadBackup(b: TenantBackupItem): void {
 this.backupSvc.downloadBackup(b.id).subscribe({
 next: (blob) => {
 const url = window.URL.createObjectURL(blob);
 const a = document.createElement('a');
 a.href = url;
 a.download = b.filename;
 a.click();
 window.URL.revokeObjectURL(url);
 },
 error: () => {
 this.toast.error('Error al descargar el archivo de respaldo');
 }
 });
 }

 openDetailsModal(b: TenantBackupItem): void {
 this.detailsBackup.set(b);
 this.showDetailsModal.set(true);
 }

 closeDetailsModal(): void {
 this.showDetailsModal.set(false);
 this.detailsBackup.set(null);
 }

 openRestoreModal(b: TenantBackupItem): void {
 this.targetBackup.set(b);
 this.restoreConfirmationText = '';
 this.showRestoreModal.set(true);
 }

 closeRestoreModal(): void {
 this.showRestoreModal.set(false);
 this.targetBackup.set(null);
 this.restoreConfirmationText = '';
 }

 confirmRestore(): void {
 if (!this.targetBackup() || this.restoreConfirmationText !== 'RESTORE') return;
 this.restoring.set(true);

 this.backupSvc.restoreBackup(this.targetBackup()!.id, 'RESTORE').subscribe({
 next: (res: any) => {
 this.restoring.set(false);
 const data = res?.data || res || {};

 if (data.status === 'NO_CHANGES' || data.changed === false) {
 this.toast.info('El estado de la tienda ya coincide con este respaldo. No se realizaron modificaciones.');
 this.closeRestoreModal();
 return;
 }

 const totalCreated = data.totalCreated ?? 0;
 const totalUpdated = data.totalUpdated ?? 0;
 const totalDeactivated = data.totalDeactivated ?? 0;
 this.toast.success(`Tienda restaurada: +${totalCreated} creados, ~${totalUpdated} actualizados, -${totalDeactivated} revertidos. Recargando aplicación...`);
 this.closeRestoreModal();

 setTimeout(() => {
 if (typeof window !== 'undefined') {
 window.location.reload();
 }
 }, 1200);
 },
 error: (err) => {
 this.restoring.set(false);
 this.toast.error(err?.error?.message || err?.error?.error?.message || 'Error al ejecutar la restauración');
 }
 });
 }

 getOriginLabel(type?: string): string {
 if (!type) return 'Manual';
 if (type === 'PRE_RESTORE' || type === 'BEFORE_RESTORE') return 'Seguridad pre-restauración';
 if (type === 'AUTOMATIC' || type === 'SCHEDULED') return 'Automático';
 return 'Manual';
 }

 getOriginBadgeClass(type?: string): string {
 if (type === 'PRE_RESTORE' || type === 'BEFORE_RESTORE') {
 return 'bg-amber-950 text-amber-300 border-amber-800';
 }
 if (type === 'AUTOMATIC' || type === 'SCHEDULED') {
 return 'bg-emerald-950 text-emerald-300 border-emerald-800';
 }
 return 'bg-sky-950 text-sky-300 border-sky-800';
 }

 formatBytes(bytes?: number): string {
 if (!bytes || bytes === 0) return '0 B';
 const k = 1024;
 const sizes = ['B', 'KB', 'MB', 'GB'];
 const i = Math.floor(Math.log(bytes) / Math.log(k));
 return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
 }
}
