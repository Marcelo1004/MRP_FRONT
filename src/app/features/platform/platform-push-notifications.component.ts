import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { finalize } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PageResponse } from '../../models/api.models';
import { ToastService } from '../../shared/toast/toast.service';

interface PushStats {
  totalCampaigns: number;
  totalDeliveredNotifications: number;
  registeredActiveDevices: number;
  totalActiveUsers: number;
}

interface PushAudienceOptions {
  roles: string[];
  organizations: { id: number; code: string; name: string }[];
  users: { id: number; username: string; fullName: string; email: string }[];
}

interface PushCampaign {
  id: number;
  title: string;
  body: string;
  category: string;
  targetType: string;
  targetRole: string | null;
  targetOrganizationId: number | null;
  targetOrganizationName: string | null;
  deepLink: string | null;
  recipientsCount: number;
  deliveredDevicesCount: number;
  createdByUsername: string;
  createdAt: string;
}

const API = `${environment.apiUrl}/platform/push-notifications`;

@Component({
  selector: 'app-platform-push-notifications',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-950/70 text-amber-300 border border-amber-700/60 uppercase tracking-wider">
            Exclusivo SuperAdmin
          </span>
          <h1 class="text-2xl font-bold text-white tracking-tight mt-2">Notificaciones Push Personalizadas</h1>
          <p class="text-xs text-slate-400 mt-1">
            Envía avisos, promociones o alertas operativas en tiempo real hacia la app móvil y cuentas de plataforma.
          </p>
        </div>
        <button
          type="button"
          (click)="reloadAll()"
          class="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors cursor-pointer">
          Actualizar métricas
        </button>
      </div>

      <!-- KPIs -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
          <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Campañas Enviadas</p>
          <p class="text-2xl font-bold text-white mt-1 tabular-nums">{{ stats()?.totalCampaigns ?? 0 }}</p>
        </div>
        <div class="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
          <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Notificaciones Entregadas</p>
          <p class="text-2xl font-bold text-sky-400 mt-1 tabular-nums">{{ stats()?.totalDeliveredNotifications ?? 0 }}</p>
        </div>
        <div class="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
          <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Dispositivos Activos</p>
          <p class="text-2xl font-bold text-emerald-400 mt-1 tabular-nums">{{ stats()?.registeredActiveDevices ?? 0 }}</p>
        </div>
        <div class="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
          <p class="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Usuarios Activos</p>
          <p class="text-2xl font-bold text-indigo-400 mt-1 tabular-nums">{{ stats()?.totalActiveUsers ?? 0 }}</p>
        </div>
      </div>

      <!-- Compositor + Vista previa móvil -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form (ngSubmit)="sendCampaign()" class="lg:col-span-2 rounded-2xl bg-slate-900/90 border border-slate-800 p-6 space-y-4">
          <h2 class="text-sm font-bold text-white uppercase tracking-wider">Redactor de Notificación</h2>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="md:col-span-2">
              <label class="block text-xs font-semibold text-slate-300 mb-1">Título *</label>
              <input
                type="text"
                maxlength="140"
                [ngModel]="title()"
                (ngModelChange)="title.set($event)"
                name="title"
                required
                placeholder="Ej: ¡Novedades en el catálogo!"
                class="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm px-3.5 py-2.5 focus:outline-none focus:border-sky-500" />
            </div>

            <div class="md:col-span-2">
              <label class="block text-xs font-semibold text-slate-300 mb-1">Mensaje * ({{ body().length }}/500)</label>
              <textarea
                rows="3"
                maxlength="500"
                [ngModel]="body()"
                (ngModelChange)="body.set($event)"
                name="body"
                required
                placeholder="Escribe el contenido claro y conciso que recibirá el usuario..."
                class="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm px-3.5 py-2.5 focus:outline-none focus:border-sky-500"></textarea>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Categoría</label>
              <select
                [ngModel]="category()"
                (ngModelChange)="category.set($event)"
                name="category"
                class="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm px-3.5 py-2.5 focus:outline-none focus:border-sky-500">
                <option value="ANNOUNCEMENT">Anuncio</option>
                <option value="PROMOTION">Promoción</option>
                <option value="SYSTEM">Sistema</option>
                <option value="ALERT">Alerta</option>
                <option value="MAINTENANCE">Mantenimiento</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Destino / Deep Link (opcional)</label>
              <input
                type="text"
                [ngModel]="deepLink()"
                (ngModelChange)="deepLink.set($event)"
                name="deepLink"
                placeholder="/businesses, /orders, /profile"
                class="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm px-3.5 py-2.5 focus:outline-none focus:border-sky-500" />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Audiencia objetivo *</label>
              <select
                [ngModel]="targetType()"
                (ngModelChange)="targetType.set($event)"
                name="targetType"
                class="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm px-3.5 py-2.5 focus:outline-none focus:border-sky-500">
                <option value="ALL_CLIENTS">Todos los clientes (App móvil)</option>
                <option value="ALL_USERS">Todos los usuarios activos</option>
                <option value="ROLE">Por rol específico</option>
                <option value="ORGANIZATION">Por empresa / tienda</option>
                <option value="SPECIFIC_USERS">Usuarios específicos</option>
              </select>
            </div>

            @if (targetType() === 'ROLE') {
              <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Rol destino *</label>
                <select
                  [ngModel]="targetRole()"
                  (ngModelChange)="targetRole.set($event)"
                  name="targetRole"
                  class="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm px-3.5 py-2.5 focus:outline-none focus:border-sky-500">
                  <option value="">Selecciona un rol</option>
                  @for (r of audiences()?.roles || []; track r) {
                    <option [value]="r">{{ r }}</option>
                  }
                </select>
              </div>
            }

            @if (targetType() === 'ORGANIZATION') {
              <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Organización destino *</label>
                <select
                  [ngModel]="targetOrgId()"
                  (ngModelChange)="targetOrgId.set($event ? +$event : null)"
                  name="targetOrgId"
                  class="w-full rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm px-3.5 py-2.5 focus:outline-none focus:border-sky-500">
                  <option value="">Selecciona una empresa</option>
                  @for (org of audiences()?.organizations || []; track org.id) {
                    <option [value]="org.id">{{ org.name }} ({{ org.code }})</option>
                  }
                </select>
              </div>
            }
          </div>

          @if (targetType() === 'SPECIFIC_USERS') {
            <div class="space-y-2 pt-1">
              <label class="block text-xs font-semibold text-slate-300">
                Selecciona usuarios ({{ selectedUserIds().length }} elegidos)
              </label>
              <div class="max-h-44 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                @for (u of audiences()?.users || []; track u.id) {
                  <button
                    type="button"
                    (click)="toggleUser(u.id)"
                    class="text-left px-3 py-2 rounded-lg text-xs border transition-colors cursor-pointer"
                    [class.bg-sky-900/60]="selectedUserIds().includes(u.id)"
                    [class.border-sky-500]="selectedUserIds().includes(u.id)"
                    [class.text-white]="selectedUserIds().includes(u.id)"
                    [class.bg-slate-900]="!selectedUserIds().includes(u.id)"
                    [class.border-slate-800]="!selectedUserIds().includes(u.id)"
                    [class.text-slate-300]="!selectedUserIds().includes(u.id)">
                    <span class="font-semibold block">{{ u.fullName }}</span>
                    <span class="text-[11px] text-slate-400">{{ u.username }}</span>
                  </button>
                }
              </div>
            </div>
          }

          <div class="flex items-center justify-end pt-2">
            <button
              type="submit"
              [disabled]="sending() || !canSubmit()"
              class="px-5 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white shadow-lg shadow-sky-600/20 disabled:opacity-50 cursor-pointer">
              {{ sending() ? 'Enviando...' : 'Enviar Notificación Push' }}
            </button>
          </div>
        </form>

        <!-- Vista previa móvil -->
        <div class="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <h2 class="text-sm font-bold text-white uppercase tracking-wider mb-4">Vista Previa Móvil</h2>
            <div class="rounded-[28px] bg-slate-950 border-2 border-slate-700 p-4 space-y-4 shadow-2xl">
              <div class="flex items-center justify-between text-[10px] text-slate-500 px-1">
                <span>9:41</span>
                <span>MRP Clientes</span>
              </div>
              <div class="rounded-2xl bg-slate-900 border border-slate-700/80 p-3.5 shadow-lg">
                <div class="flex items-center gap-2 mb-1.5">
                  <span class="w-5 h-5 rounded-md bg-sky-600 text-white text-[10px] font-black flex items-center justify-center">M</span>
                  <span class="text-[10px] font-bold uppercase tracking-wider text-sky-400">{{ categoryLabel(category()) }}</span>
                  <span class="ml-auto text-[10px] text-slate-500">ahora</span>
                </div>
                <p class="text-xs font-bold text-white">{{ title().trim() || 'Título de la notificación' }}</p>
                <p class="text-[11px] text-slate-300 mt-1 leading-relaxed">
                  {{ body().trim() || 'Aquí verás cómo se mostrará tu mensaje en los dispositivos de los usuarios.' }}
                </p>
                @if (deepLink().trim()) {
                  <p class="text-[10px] text-sky-400 mt-2 font-mono">→ {{ deepLink().trim() }}</p>
                }
              </div>
            </div>
          </div>

          <p class="text-[11px] text-slate-400 mt-4 leading-relaxed">
            Cada envío queda persistido en la bandeja del usuario, se despacha como banner push en tiempo real en la app móvil y se registra en la bitácora de auditoría.
          </p>
        </div>
      </div>

      <!-- Historial de campañas -->
      <div class="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden">
        <div class="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 class="text-sm font-bold text-white uppercase tracking-wider">Historial de Campañas</h2>
          <span class="text-xs text-slate-400">{{ campaigns().length }} campañas</span>
        </div>

        @if (loading()) {
          <div class="p-8 text-center text-xs text-slate-400">Cargando campañas...</div>
        } @else if (campaigns().length === 0) {
          <div class="p-10 text-center text-xs text-slate-400">Aún no se han enviado campañas personalizadas.</div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-xs text-left">
              <thead class="bg-slate-950/70 text-slate-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th class="px-5 py-3">Fecha</th>
                  <th class="px-5 py-3">Título / Mensaje</th>
                  <th class="px-5 py-3">Categoría</th>
                  <th class="px-5 py-3">Audiencia</th>
                  <th class="px-5 py-3 text-right">Usuarios</th>
                  <th class="px-5 py-3 text-right">Dispositivos</th>
                  <th class="px-5 py-3">Enviado por</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800/80">
                @for (c of campaigns(); track c.id) {
                  <tr class="hover:bg-slate-800/40 transition-colors">
                    <td class="px-5 py-3 text-slate-400 whitespace-nowrap">{{ c.createdAt | date:'dd/MM/yyyy HH:mm' }}</td>
                    <td class="px-5 py-3 max-w-sm">
                      <p class="font-bold text-white">{{ c.title }}</p>
                      <p class="text-[11px] text-slate-400 truncate">{{ c.body }}</p>
                    </td>
                    <td class="px-5 py-3">
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-950/80 text-sky-300 border border-sky-800/60">
                        {{ categoryLabel(c.category) }}
                      </span>
                    </td>
                    <td class="px-5 py-3 text-slate-300">
                      {{ targetLabel(c) }}
                    </td>
                    <td class="px-5 py-3 text-right font-bold text-white tabular-nums">{{ c.recipientsCount }}</td>
                    <td class="px-5 py-3 text-right font-semibold text-emerald-400 tabular-nums">{{ c.deliveredDevicesCount }}</td>
                    <td class="px-5 py-3 text-slate-400">{{ c.createdByUsername }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `
})
export class PlatformPushNotificationsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);

  protected readonly stats = signal<PushStats | null>(null);
  protected readonly audiences = signal<PushAudienceOptions | null>(null);
  protected readonly campaigns = signal<PushCampaign[]>([]);
  protected readonly loading = signal(false);
  protected readonly sending = signal(false);

  protected readonly title = signal('');
  protected readonly body = signal('');
  protected readonly category = signal('ANNOUNCEMENT');
  protected readonly targetType = signal('ALL_CLIENTS');
  protected readonly targetRole = signal('');
  protected readonly targetOrgId = signal<number | null>(null);
  protected readonly selectedUserIds = signal<number[]>([]);
  protected readonly deepLink = signal('');

  protected readonly canSubmit = computed(() => {
    if (!this.title().trim() || !this.body().trim()) return false;
    const t = this.targetType();
    if (t === 'ROLE') return !!this.targetRole();
    if (t === 'ORGANIZATION') return !!this.targetOrgId();
    if (t === 'SPECIFIC_USERS') return this.selectedUserIds().length > 0;
    return true;
  });

  ngOnInit(): void {
    this.reloadAll();
  }

  protected reloadAll(): void {
    this.loading.set(true);
    this.http.get<ApiResponse<PushStats>>(`${API}/stats`).subscribe({
      next: r => this.stats.set(r.data ?? null),
      error: () => {},
    });
    this.http.get<ApiResponse<PushAudienceOptions>>(`${API}/audiences`).subscribe({
      next: r => this.audiences.set(r.data ?? null),
      error: () => {},
    });
    this.http.get<ApiResponse<PageResponse<PushCampaign>>>(`${API}/campaigns?page=0&size=30`)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: r => this.campaigns.set(r.data?.content ?? []),
        error: () => this.toast.error('No se pudo cargar el historial de campañas push.'),
      });
  }

  protected toggleUser(userId: number): void {
    const cur = this.selectedUserIds();
    this.selectedUserIds.set(
      cur.includes(userId) ? cur.filter(id => id !== userId) : [...cur, userId]
    );
  }

  protected sendCampaign(): void {
    if (!this.canSubmit() || this.sending()) return;
    this.sending.set(true);
    const payload = {
      title: this.title().trim(),
      body: this.body().trim(),
      category: this.category(),
      targetType: this.targetType(),
      targetRole: this.targetType() === 'ROLE' ? this.targetRole() : null,
      targetOrganizationId: this.targetType() === 'ORGANIZATION' ? this.targetOrgId() : null,
      targetUserIds: this.targetType() === 'SPECIFIC_USERS' ? this.selectedUserIds() : null,
      deepLink: this.deepLink().trim() || null,
    };

    this.http.post<ApiResponse<PushCampaign>>(`${API}/send`, payload)
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: res => {
          const c = res.data;
          this.toast.success(`Notificación enviada a ${c?.recipientsCount ?? 0} usuarios.`);
          this.title.set('');
          this.body.set('');
          this.deepLink.set('');
          this.selectedUserIds.set([]);
          this.reloadAll();
        },
        error: err => {
          this.toast.error(err?.error?.error?.message || 'No se pudo enviar la notificación push.');
        },
      });
  }

  protected categoryLabel(cat: string): string {
    const map: Record<string, string> = {
      ANNOUNCEMENT: 'Anuncio',
      PROMOTION: 'Promoción',
      SYSTEM: 'Sistema',
      ALERT: 'Alerta',
      MAINTENANCE: 'Mantenimiento',
      ORDER: 'Pedido',
      PAYMENT: 'Pago',
      DELIVERY: 'Entrega',
      INVOICE: 'Factura',
      DISPUTE: 'Incidencia',
    };
    return map[cat] || cat;
  }

  protected targetLabel(c: PushCampaign): string {
    switch (c.targetType) {
      case 'ALL_USERS': return 'Todos los usuarios';
      case 'ALL_CLIENTS': return 'Todos los clientes';
      case 'ROLE': return `Rol: ${c.targetRole || ''}`;
      case 'ORGANIZATION': return `Tienda: ${c.targetOrganizationName || ('#' + c.targetOrganizationId)}`;
      case 'SPECIFIC_USERS': return `${c.recipientsCount} seleccionados`;
      default: return c.targetType;
    }
  }
}
