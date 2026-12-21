import { Component, DestroyRef, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ClientOrderService, CustomerOrderSummary } from '../../core/services/client-order.service';

@Component({
  selector: 'app-client-orders',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="space-y-6 page-enter">
      <div class="border-b border-slate-200 dark:border-slate-700 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Mis Pedidos</h1>
          <p class="text-xs text-slate-600 dark:text-slate-400 mt-1">Historial unificado de todas tus compras en las tiendas de la plataforma.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            (click)="loadOrders(true)"
            [disabled]="loading()"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white/80 dark:bg-slate-800/80 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50">
            <svg class="w-3.5 h-3.5" [class.animate-spin]="loading()" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
            Actualizar
          </button>
          <a routerLink="/negocios" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white/80 dark:bg-slate-800/80 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
            Explorar negocios
          </a>
          <a routerLink="/cliente/carrito" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 transition-colors shadow-sm">
            Ver Carrito
          </a>
        </div>
      </div>

      <!-- Filtros de estado -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap gap-2">
          @for (f of statusFilters; track f.value) {
            <button
              type="button"
              (click)="setFilter(f.value)"
              class="px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors border"
              [class.bg-sky-700]="selectedStatus() === f.value"
              [class.text-white]="selectedStatus() === f.value"
              [class.border-sky-700]="selectedStatus() === f.value"
              [class.bg-white/80]="selectedStatus() !== f.value"
              [class.dark:bg-slate-800/80]="selectedStatus() !== f.value"
              [class.text-slate-700]="selectedStatus() !== f.value"
              [class.dark:text-slate-200]="selectedStatus() !== f.value"
              [class.border-slate-300]="selectedStatus() !== f.value"
              [class.dark:border-slate-700]="selectedStatus() !== f.value">
              {{ f.label }}
            </button>
          }
        </div>
        @if (lastUpdated()) {
          <span class="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
            Actualizado: {{ lastUpdated() | date:'HH:mm:ss' }}
          </span>
        }
      </div>

      @if (loading() && orders().length === 0) {
        <div class="p-12 text-center text-slate-500 glass-card rounded-2xl">
          <div class="inline-block animate-spin rounded-full h-8 w-8 border-4 border-slate-200 border-t-sky-700 mb-2"></div>
          <p class="text-xs">Cargando tus pedidos...</p>
        </div>
      } @else if (orders().length === 0) {
        <div class="p-12 text-center glass-card rounded-2xl space-y-4">
          <div class="w-14 h-14 rounded-2xl bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300 flex items-center justify-center mx-auto">
            <svg class="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25c-.669 0-1.188-.578-1.119-1.243l1.263-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119.993z" />
            </svg>
          </div>
          <div class="space-y-1">
            <h3 class="text-base font-bold text-slate-900 dark:text-white">
              {{ selectedStatus() === 'ALL' ? 'Aún no realizaste pedidos' : 'Sin pedidos en este estado' }}
            </h3>
            <p class="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
              {{ selectedStatus() === 'ALL'
                ? 'Explora las tiendas disponibles y agrega productos a tu carrito. Al confirmar tu primera compra quedarás vinculado automáticamente con esa tienda.'
                : 'Prueba seleccionando otro filtro de estado.' }}
            </p>
          </div>
          @if (selectedStatus() === 'ALL') {
            <a routerLink="/negocios" class="inline-flex px-5 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold shadow-sm transition-colors">
              Explorar negocios
            </a>
          }
        </div>
      } @else {
        <div class="glass-card rounded-2xl overflow-hidden">
          <div class="overflow-x-auto">
            <table class="glass-table w-full text-left text-xs text-slate-700 dark:text-slate-200">
              <thead class="text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th class="py-3.5 px-4">Pedido #</th>
                  <th class="py-3.5 px-4">Tienda</th>
                  <th class="py-3.5 px-4">Fecha</th>
                  <th class="py-3.5 px-4">Productos</th>
                  <th class="py-3.5 px-4 text-right">Total</th>
                  <th class="py-3.5 px-4">Pago</th>
                  <th class="py-3.5 px-4">Estado</th>
                  <th class="py-3.5 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200/70 dark:divide-slate-700/60">
                @for (o of orders(); track o.id) {
                  <tr class="hover:bg-slate-100/60 dark:hover:bg-slate-800/50 transition-colors">
                    <td class="py-3.5 px-4 font-mono font-bold text-sky-800 dark:text-sky-300 whitespace-nowrap">
                      {{ o.orderCode || o.orderNumber }}
                    </td>
                    <td class="py-3.5 px-4 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      {{ o.organizationName || o.organizationCode || '—' }}
                    </td>
                    <td class="py-3.5 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {{ o.createdAt | date:'dd/MM/yyyy HH:mm' }}
                    </td>
                    <td class="py-3.5 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {{ (o.itemsCount ?? o.totalItems ?? 0) }} {{ (o.itemsCount ?? o.totalItems ?? 0) === 1 ? 'ítem' : 'ítems' }}
                      <span class="text-slate-500 dark:text-slate-400">({{ o.totalQuantity }} uds.)</span>
                    </td>
                    <td class="py-3.5 px-4 text-right font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {{ (o.totalAmount ?? 0) | number:'1.2-2' }} {{ o.currency || 'BOB' }}
                    </td>
                    <td class="py-3.5 px-4 whitespace-nowrap">
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border"
                            [ngClass]="getPaymentBadgeClass(o.paymentStatus)">
                        {{ getPaymentLabel(o.paymentStatus) }}
                      </span>
                    </td>
                    <td class="py-3.5 px-4 whitespace-nowrap">
                      <span class="order-status-badge order-status-{{ o.status }}">
                        {{ getStatusLabel(o.status) }}
                      </span>
                    </td>
                    <td class="py-3.5 px-4 text-right whitespace-nowrap">
                      <a [routerLink]="['/cliente/pedidos', o.id]"
                         class="inline-flex items-center gap-1 text-xs text-sky-700 dark:text-sky-300 hover:underline font-semibold">
                        Ver detalle →
                      </a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
})
export class ClientOrdersComponent implements OnInit {
  private readonly orderService = inject(ClientOrderService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly orders = signal<CustomerOrderSummary[]>([]);
  protected readonly loading = signal(true);
  protected readonly selectedStatus = signal('ALL');
  protected readonly lastUpdated = signal<Date | null>(null);

  protected readonly statusFilters = [
    { label: 'Todos', value: 'ALL' },
    { label: 'Solicitados', value: 'REQUESTED' },
    { label: 'Aceptados', value: 'ACCEPTED' },
    { label: 'En Producción', value: 'IN_PRODUCTION' },
    { label: 'Listos', value: 'READY' },
    { label: 'En Entrega', value: 'IN_DELIVERY' },
    { label: 'Completados', value: 'COMPLETED' },
    { label: 'Incidencias', value: 'DISPUTED' },
    { label: 'Cambiados', value: 'EXCHANGED' },
    { label: 'Reembolsados', value: 'REFUNDED' },
    { label: 'Cancelados', value: 'CANCELLED' },
  ];

  ngOnInit(): void {
    this.loadOrders(true);
    const intervalId = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        this.loadOrders(false);
      }
    }, 30000);
    this.destroyRef.onDestroy(() => clearInterval(intervalId));
  }

  protected setFilter(status: string): void {
    this.selectedStatus.set(status);
    this.loadOrders(true);
  }

  protected loadOrders(showSpinner = true): void {
    if (showSpinner) {
      this.loading.set(true);
    }
    this.orderService.getMyOrders(this.selectedStatus()).subscribe({
      next: page => {
        this.orders.set(page.content || []);
        this.lastUpdated.set(new Date());
        this.loading.set(false);
      },
      error: () => {
        if (showSpinner) {
          this.orders.set([]);
        }
        this.loading.set(false);
      },
    });
  }

  protected getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      REQUESTED: 'Solicitado',
      ACCEPTED: 'Aceptado',
      PLANNED: 'Planificado',
      IN_PRODUCTION: 'En Producción',
      READY: 'Listo para Entrega',
      IN_DELIVERY: 'En Entrega',
      COMPLETED: 'Completado',
      DELIVERED: 'Entregado',
      DISPUTED: 'Incidencia abierta',
      EXCHANGE_REQUESTED: 'Cambio solicitado',
      EXCHANGED: 'Cambiado',
      REFUNDED: 'Reembolsado',
      CANCELLED: 'Cancelado',
    };
    return labels[status] || status;
  }

  protected getPaymentLabel(status?: string | null): string {
    switch (status) {
      case 'PAID': return 'Pagado';
      case 'PAYMENT_SUBMITTED': return 'En revisión';
      case 'PENDING_ON_DELIVERY': return 'Contra entrega';
      case 'REFUNDED': return 'Reembolsado';
      case 'REJECTED': return 'Rechazado';
      default: return 'Pendiente';
    }
  }

  protected getPaymentBadgeClass(status?: string | null): string {
    switch (status) {
      case 'PAID': return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800';
      case 'PAYMENT_SUBMITTED': return 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800';
      case 'PENDING_ON_DELIVERY': return 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600';
      case 'REFUNDED': return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800';
      case 'REJECTED': return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800';
      default: return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800';
    }
  }
}
