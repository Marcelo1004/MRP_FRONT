import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BackupService } from '../../core/services/backup.service';
import { BackupRecord, RestoreResponse } from '../../models/backup.models';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
 selector: 'app-platform-backups',
 standalone: true,
 imports: [CommonModule, FormsModule],
 template: `
 <div class="space-y-6 page-enter">
 <!-- Header -->
 <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-950/70 p-6 rounded-2xl border border-slate-800 backdrop-blur-sm">
 <div>
 <div class="flex items-center gap-3">
 <div class="w-10 h-10 rounded-xl bg-indigo-950 text-indigo-400 border border-indigo-800/60 flex items-center justify-center font-bold">
 <svg class="w-6 h-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 5.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
 </svg>
 </div>
 <div>
 <h1 class="text-xl font-bold text-white tracking-tight">Respaldos de Base de Datos PostgreSQL</h1>
 <p class="text-xs text-slate-400">pg_dump completo, integridad SHA-256, Azure Blob Storage y retención de 30 días</p>
 </div>
 </div>
 </div>

 <button
 type="button"
 (click)="triggerManualBackup()"
 [disabled]="creatingBackup()"
 class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/25 transition-all self-start sm:self-auto disabled:opacity-50">
 <svg class="w-4 h-4" [class.animate-spin]="creatingBackup()" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
 </svg>
 <span>{{ creatingBackup() ? 'Ejecutando pg_dump...' : 'Generar Respaldo Manual Ahora' }}</span>
 </button>
 </div>

 <!-- Info Banner -->
 <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
 <div class="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-start gap-3">
 <div class="p-2 rounded-lg bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
 <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
 </svg>
 </div>
 <div>
 <h4 class="text-xs font-bold text-white">Integridad Criptográfica</h4>
 <p class="text-[11px] text-slate-400 mt-0.5">Cada respaldo genera y valida su huella SHA-256 antes y durante cualquier restauración.</p>
 </div>
 </div>

 <div class="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-start gap-3">
 <div class="p-2 rounded-lg bg-sky-950/60 text-sky-400 border border-sky-800/60">
 <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15a4.5 4.5 0 004.5 4.5H18a3.75 3.75 0 001.332-7.257 3 3 0 00-3.758-3.848 5.25 5.25 0 00-10.233 2.33A4.502 4.502 0 002.25 15z" />
 </svg>
 </div>
 <div>
 <h4 class="text-xs font-bold text-white">Azure Blob & Local Fallback</h4>
 <p class="text-[11px] text-slate-400 mt-0.5">Almacenamiento seguro fuera del servidor de BD con fallback local transparente para desarrollo.</p>
 </div>
 </div>

 <div class="bg-slate-950/60 p-4 rounded-xl border border-slate-800 flex items-start gap-3">
 <div class="p-2 rounded-lg bg-amber-950/60 text-amber-400 border border-amber-800/60">
 <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 </div>
 <div>
 <h4 class="text-xs font-bold text-white">Retención y Scheduler</h4>
 <p class="text-[11px] text-slate-400 mt-0.5">Ejecución automática diaria programada y purga de backups con antigüedad superior a 30 días.</p>
 </div>
 </div>
 </div>

 <!-- Backups Table -->
 <div class="bg-slate-950/60 rounded-2xl border border-slate-800 overflow-hidden">
 <div class="overflow-x-auto">
 <table class="glass-table w-full text-left text-xs text-slate-300">
 <thead class="bg-slate-900/80 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
 <tr>
 <th class="px-4 py-3.5">ID / UUID</th>
 <th class="px-4 py-3.5">Fecha Inicio</th>
 <th class="px-4 py-3.5">Tipo</th>
 <th class="px-4 py-3.5">Estado</th>
 <th class="px-4 py-3.5">Tamaño</th>
 <th class="px-4 py-3.5">Checksum SHA-256</th>
 <th class="px-4 py-3.5">Solicitado Por</th>
 <th class="px-4 py-3.5 text-right">Acción</th>
 </tr>
 </thead>
 <tbody class="divide-y divide-slate-800/60">
 @if (loading()) {
 <tr>
 <td colspan="8" class="text-center py-10 text-slate-500">
 <div class="inline-block animate-spin rounded-full h-6 w-6 border-2 border-indigo-500 border-t-transparent mb-2"></div>
 <p>Consultando historial de respaldos...</p>
 </td>
 </tr>
 } @else if (backups().length === 0) {
 <tr>
 <td colspan="8" class="text-center py-12 text-slate-500">
 No se han registrado respaldos en el sistema.
 </td>
 </tr>
 } @else {
 @for (b of backups(); track b.id) {
 <tr class="hover:bg-slate-900/40 transition-colors">
 <td class="px-4 py-3 whitespace-nowrap">
 <div class="font-bold text-white">#{{ b.id }}</div>
 <div class="font-mono text-[10px] text-slate-500">{{ b.uuid }}</div>
 </td>
 <td class="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-slate-400">
 {{ b.startedAt | date:'yyyy-MM-dd HH:mm:ss' }}
 </td>
 <td class="px-4 py-3">
 <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-slate-300 border border-slate-700">
 {{ b.type }}
 </span>
 </td>
 <td class="px-4 py-3">
 <span
 class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
 [class.bg-emerald-950]="b.status === 'COMPLETED'"
 [class.text-emerald-400]="b.status === 'COMPLETED'"
 [class.border]="true"
 [class.border-emerald-800]="b.status === 'COMPLETED'"
 [class.bg-blue-950]="b.status === 'RUNNING'"
 [class.text-blue-400]="b.status === 'RUNNING'"
 [class.border-blue-800]="b.status === 'RUNNING'"
 [class.bg-rose-950]="b.status === 'FAILED'"
 [class.text-rose-400]="b.status === 'FAILED'"
 [class.border-rose-800]="b.status === 'FAILED'">
 {{ b.status }}
 </span>
 </td>
 <td class="px-4 py-3 whitespace-nowrap text-slate-300 font-mono text-[11px]">
 {{ formatSize(b.sizeBytes) }}
 </td>
 <td class="px-4 py-3">
 <div class="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
 <span class="truncate max-w-[140px]" [title]="b.checksumSha256 || 'N/A'">
 {{ b.checksumSha256 ? (b.checksumSha256 | slice:0:16) + '...' : '-' }}
 </span>
 @if (b.checksumSha256) {
 <button
 type="button"
 (click)="copyChecksum(b.checksumSha256)"
 title="Copiar checksum completo"
 class="p-1 hover:text-white transition-colors">
 <svg class="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
 </svg>
 </button>
 }
 </div>
 </td>
 <td class="px-4 py-3 text-slate-400">
 {{ b.requestedBy }}
 </td>
 <td class="px-4 py-3 text-right">
 @if (b.status === 'COMPLETED') {
 <button
 type="button"
 (click)="openRestoreModal(b)"
 class="px-2.5 py-1 rounded text-xs font-semibold text-rose-400 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 transition-colors">
 Restaurar
 </button>
 } @else if (b.status === 'FAILED') {
 <span class="text-[10px] text-rose-400" [title]="b.errorMessage || 'Error'">Error</span>
 } @else {
 <span class="text-[10px] text-slate-500">-</span>
 }
 </td>
 </tr>
 }
 }
 </tbody>
 </table>
 </div>
 </div>

 <!-- Controlled Restore Modal -->
 @if (restoreTarget()) {
 <div class="fixed inset-0 lg-backdrop z-[80] flex items-center justify-center p-4 ">
 <div class="glass-modal modal-enter rounded-2xl border border-rose-800 max-w-md w-full p-6 space-y-4 text-slate-200">
 <div class="flex items-center gap-3 text-rose-400 pb-3 border-b border-slate-800">
 <svg class="w-6 h-6 shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
 </svg>
 <div>
 <h3 class="text-base font-bold text-white">Operación Crítica de Restauración</h3>
 <p class="text-xs text-rose-300">Respaldo #{{ restoreTarget()?.id }} ({{ restoreTarget()?.uuid }})</p>
 </div>
 </div>

 <div class="space-y-3 text-xs text-slate-300">
 <p>
 La restauración verificará la integridad criptográfica descargando el archivo y contrastando su hash <strong class="text-white">SHA-256</strong>.
 </p>
 <div class="bg-rose-950/40 p-3 rounded-lg border border-rose-900/60 text-rose-200">
 <p class="font-semibold mb-1">Aviso de Integridad Multi-Tenant:</p>
 <p class="text-[11px] leading-relaxed">
 Para restaurar la base de datos completa sin causar fallos de conexión concurrentes ni afectación cruzada de esquemas, el sistema valida la firma y emite el comando operativo controlado para el administrador.
 </p>
 </div>

 <div>
 <label class="block text-xs font-semibold text-slate-300 mb-1">
 Escriba <span class="font-mono text-rose-400 font-bold">RESTORE</span> para confirmar:
 </label>
 <input
 type="text"
 [(ngModel)]="restoreConfirmation"
 placeholder="RESTORE"
 class="w-full text-xs font-mono px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-rose-500 uppercase" />
 </div>
 </div>

 @if (restoreResult()) {
 <div class="bg-emerald-950/60 p-3 rounded-lg border border-emerald-800 text-emerald-300 text-xs space-y-1">
 <p class="font-bold flex items-center gap-1.5">
 <svg class="w-4 h-4 text-emerald-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" />
 </svg>
 <span>Integridad SHA-256 Verificada</span>
 </p>
 <p class="text-[11px]">{{ restoreResult()?.message }}</p>
 </div>
 }

 <div class="pt-3 border-t border-slate-800 flex justify-end gap-2">
 <button
 type="button"
 (click)="closeRestoreModal()"
 class="px-4 py-2 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors">
 Cancelar
 </button>
 @if (!restoreResult()) {
 <button
 type="button"
 (click)="confirmRestore()"
 [disabled]="restoreConfirmation.trim() !== 'RESTORE' || isRestoring()"
 class="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
 {{ isRestoring() ? 'Verificando SHA-256...' : 'Confirmar y Verificar Restauración' }}
 </button>
 }
 </div>
 </div>
 </div>
 }
 </div>
 `
})
export class PlatformBackupsComponent implements OnInit {
 private readonly backupSvc = inject(BackupService);
 private readonly toast = inject(ToastService);

 backups = signal<BackupRecord[]>([]);
 loading = signal(false);
 creatingBackup = signal(false);

 restoreTarget = signal<BackupRecord | null>(null);
 restoreConfirmation = '';
 isRestoring = signal(false);
 restoreResult = signal<RestoreResponse | null>(null);

 ngOnInit(): void {
 this.loadBackups();
 }

 loadBackups(): void {
 this.loading.set(true);
 this.backupSvc.getBackups(0, 50).subscribe({
 next: (resp) => {
 this.backups.set(resp.content || []);
 this.loading.set(false);
 },
 error: () => {
 this.toast.error('Error al cargar la lista de respaldos');
 this.loading.set(false);
 }
 });
 }

 triggerManualBackup(): void {
 this.creatingBackup.set(true);
 this.backupSvc.triggerManualBackup().subscribe({
 next: (record) => {
 this.creatingBackup.set(false);
 this.toast.success(`Respaldo #${record.id} iniciado exitosamente`);
 this.loadBackups();
 },
 error: (err) => {
 this.creatingBackup.set(false);
 const msg = err.error?.message || 'Error al ejecutar el respaldo manual';
 this.toast.error(msg);
 this.loadBackups();
 }
 });
 }

 openRestoreModal(record: BackupRecord): void {
 this.restoreTarget.set(record);
 this.restoreConfirmation = '';
 this.restoreResult.set(null);
 }

 closeRestoreModal(): void {
 this.restoreTarget.set(null);
 this.restoreConfirmation = '';
 this.restoreResult.set(null);
 }

 confirmRestore(): void {
 const target = this.restoreTarget();
 if (!target) return;

 this.isRestoring.set(true);
 this.backupSvc.restoreBackup(target.id, this.restoreConfirmation.trim()).subscribe({
 next: (resp) => {
 this.isRestoring.set(false);
 this.restoreResult.set(resp);
 this.toast.success('Integridad del respaldo verificada exitosamente');
 },
 error: (err) => {
 this.isRestoring.set(false);
 const msg = err.error?.message || 'Error durante la verificación de restauración';
 this.toast.error(msg);
 }
 });
 }

 copyChecksum(checksum: string): void {
 navigator.clipboard.writeText(checksum);
 this.toast.success('Checksum SHA-256 copiado al portapapeles');
 }

 formatSize(bytes: number | null): string {
 if (!bytes || bytes === 0) return '0 B';
 const k = 1024;
 const sizes = ['B', 'KB', 'MB', 'GB'];
 const i = Math.floor(Math.log(bytes) / Math.log(k));
 return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
 }
}
