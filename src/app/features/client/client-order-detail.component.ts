import { Component, DestroyRef, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ClientOrderService, CustomerOrderDetail } from '../../core/services/client-order.service';
import { AuthService } from '../../auth/auth.service';
import { StorePaymentConfig } from '../../models/public.models';
import { resolveMediaUrl } from '../../core/utils/media.utils';
import { StoreLocationMapComponent } from '../../shared/store-location-map/store-location-map.component';

const RFC_EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

type StepVisualState = 'done' | 'current' | 'skipped' | 'upcoming';

function passesLuhn(digits: string): boolean {
  let sum = 0;
  let alternate = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}

@Component({
  selector: 'app-client-order-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, StoreLocationMapComponent],
  template: `
    <div class="max-w-6xl mx-auto space-y-5">
      <!-- Barra superior de navegación -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <a routerLink="/cliente/pedidos" class="text-xs text-sky-800 dark:text-sky-300 hover:underline font-semibold inline-flex items-center gap-1.5">
          ← Volver a mis pedidos
        </a>
        <div class="flex items-center gap-2">
          @if (lastUpdated()) {
            <span class="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              Actualizado {{ lastUpdated() | date:'HH:mm:ss' }}
            </span>
          }
          @if (order(); as ord) {
            <button
              type="button"
              (click)="loadDetail(ord.id, false)"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white/85 dark:bg-slate-800/85 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
              <svg class="w-3.5 h-3.5" [class.animate-spin]="refreshing()" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Actualizar
            </button>
          }
        </div>
      </div>

      @if (loading()) {
        <div class="p-16 text-center text-slate-500 glass-card rounded-3xl">
          <div class="inline-block animate-spin rounded-full h-8 w-8 border-4 border-slate-200 border-t-sky-700 mb-3"></div>
          <p class="text-xs">Cargando detalle y trazabilidad del pedido...</p>
        </div>
      } @else if (error()) {
        <div class="p-10 text-center glass-card rounded-3xl border border-rose-200 text-rose-700 dark:text-rose-300 space-y-3">
          <h3 class="font-bold text-sm">{{ error() }}</h3>
          <a routerLink="/cliente/pedidos" class="text-xs underline text-sky-800 dark:text-sky-300">Ir a la lista de pedidos</a>
        </div>
      } @else if (order(); as o) {
        <!-- Feedback global de acciones -->
        @if (actionMessage()) {
          <div class="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between gap-2">
            <span>{{ actionMessage() }}</span>
            <button type="button" (click)="actionMessage.set(null)" class="text-xs font-bold underline">Cerrar</button>
          </div>
        }
        @if (actionError()) {
          <div class="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center justify-between gap-2">
            <span>{{ actionError() }}</span>
            <button type="button" (click)="actionError.set(null)" class="text-xs font-bold underline">Cerrar</button>
          </div>
        }

        <!-- ENCABEZADO COMPACTO -->
        <div class="glass-card rounded-3xl px-5 py-4 sm:px-6 sm:py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div class="space-y-1.5 min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-mono text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">{{ o.orderCode || o.orderNumber }}</span>
              <span class="order-status-badge order-status-{{ o.status }}">
                {{ getStatusLabel(o.status) }}
              </span>
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border" [ngClass]="getPaymentBadgeClass(o.paymentStatus)">
                {{ getPaymentLabel(o.paymentStatus) }}
              </span>
            </div>
            <div class="text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-0.5">
              @if (o.organizationName) {
                <span>Tienda: <strong class="text-slate-900 dark:text-white">{{ o.organizationName }}</strong></span>
              }
              <span>Registrado {{ o.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
              @if (o.paidAt) {
                <span>· Pagado {{ o.paidAt | date:'dd/MM/yyyy HH:mm' }}</span>
              }
            </div>
          </div>

          <div class="flex items-center justify-between md:justify-end gap-4 pt-3 md:pt-0 border-t md:border-t-0 border-slate-200/70 dark:border-slate-700/70 shrink-0">
            <div class="md:text-right">
              <span class="text-[10px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 block">Total</span>
              <span class="text-xl sm:text-2xl font-extrabold text-sky-800 dark:text-sky-300 tabular-nums">
                {{ (o.totalAmount ?? 0) | number:'1.2-2' }} {{ o.currency || 'BOB' }}
              </span>
            </div>
            @if (canCancel(o.status)) {
              <button
                type="button"
                (click)="openCancelModal()"
                class="px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition-colors">
                Cancelar
              </button>
            }
          </div>
        </div>

        <!-- Banners especiales para Incidencia / Cambio / Reembolso -->
        @if (o.status === 'DISPUTED' || o.status === 'EXCHANGE_REQUESTED') {
          <div class="px-5 py-3.5 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-300 dark:border-orange-800 text-orange-950 dark:text-orange-100 text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-bold">Incidencia reportada — En revisión por la tienda.</span>
              @if (o.disputeReason) { <span class="ml-1">{{ o.disputeReason }}</span> }
            </div>
            @if (o.resolutionType) {
              <span class="px-2.5 py-0.5 rounded-full bg-orange-200/70 dark:bg-orange-900/60 font-bold text-[10px]">
                {{ o.resolutionType === 'REFUND' ? 'Solicita Reembolso' : 'Solicita Cambio' }}
              </span>
            }
          </div>
        } @else if (o.status === 'EXCHANGED') {
          <div class="px-5 py-3.5 rounded-2xl bg-violet-50 dark:bg-violet-950/40 border border-violet-300 dark:border-violet-800 text-violet-950 dark:text-violet-100 text-xs">
            <strong class="font-bold">Cambio de producto aprobado.</strong>
            @if (o.resolutionNotes) { <span class="ml-1">{{ o.resolutionNotes }}</span> }
          </div>
        } @else if (o.status === 'REFUNDED') {
          <div class="px-5 py-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-100 text-xs">
            <strong class="font-bold">Venta revertida y reembolso aprobado.</strong>
            @if (o.resolutionNotes) { <span class="ml-1">{{ o.resolutionNotes }}</span> }
          </div>
        }

        <!-- LAYOUT DESKTOP 2 COLUMNAS (Izquierda 7 / Derecha 5 sticky) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <!-- ═══ COLUMNA PRINCIPAL (IZQUIERDA, ~58-62%) ═══ -->
          <div class="lg:col-span-7 space-y-5">

            <!-- 1. Doble Confirmación de Entrega (compacta en una fila) -->
            <div class="glass-card rounded-3xl p-5 space-y-3.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 class="text-sm font-bold text-slate-900 dark:text-white">Confirmación de entrega</h2>
                  <p class="text-[11px] text-slate-600 dark:text-slate-400">
                    La venta finaliza automáticamente cuando ambas partes confirman.
                  </p>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div class="px-3.5 py-2.5 rounded-2xl glass-subcard flex items-center gap-2.5">
                  <span class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                        [ngClass]="o.storeDeliveryConfirmed ? 'bg-emerald-600 text-white' : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200'">
                    {{ o.storeDeliveryConfirmed ? '✓' : '•' }}
                  </span>
                  <div class="min-w-0">
                    <p class="font-bold text-slate-900 dark:text-white leading-tight">Tienda</p>
                    <p class="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                      {{ o.storeDeliveryConfirmed
                        ? ('Confirmada ' + (o.storeDeliveryConfirmedAt ? (o.storeDeliveryConfirmedAt | date:'dd/MM HH:mm') : ''))
                        : 'Pendiente de confirmar' }}
                    </p>
                  </div>
                </div>

                <div class="px-3.5 py-2.5 rounded-2xl glass-subcard flex items-center gap-2.5">
                  <span class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                        [ngClass]="o.clientDeliveryConfirmed ? 'bg-emerald-600 text-white' : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200'">
                    {{ o.clientDeliveryConfirmed ? '✓' : '•' }}
                  </span>
                  <div class="min-w-0">
                    <p class="font-bold text-slate-900 dark:text-white leading-tight">Cliente (tú)</p>
                    <p class="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                      {{ o.clientDeliveryConfirmed
                        ? ('Confirmada ' + (o.clientDeliveryConfirmedAt ? (o.clientDeliveryConfirmedAt | date:'dd/MM HH:mm') : ''))
                        : 'Pendiente de confirmar' }}
                    </p>
                  </div>
                </div>
              </div>

              @if (canConfirmReceipt(o) || canOpenDispute(o)) {
                <div class="flex flex-wrap items-center gap-2.5 pt-0.5">
                  @if (canConfirmReceipt(o)) {
                    <button
                      type="button"
                      (click)="confirmReceipt()"
                      [disabled]="confirmingReceipt()"
                      class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50">
                      {{ confirmingReceipt() ? 'Confirmando...' : 'Confirmar Recepción Conforme' }}
                    </button>
                  }
                  @if (canOpenDispute(o)) {
                    <button
                      type="button"
                      (click)="openDisputeModal()"
                      class="px-3.5 py-2 rounded-xl border border-orange-300 dark:border-orange-700 text-orange-800 dark:text-orange-200 hover:bg-orange-50 dark:hover:bg-orange-950/40 text-xs font-bold transition-colors">
                      Reportar problema / cambio
                    </button>
                  }
                </div>
              }
            </div>

            <!-- 2. Trazabilidad compacta y honesta -->
            <div class="glass-card rounded-3xl p-5 space-y-4">
              <div class="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-700/70 pb-2.5">
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">Trazabilidad del pedido</h2>
                <span class="text-[11px] text-slate-500 dark:text-slate-400">
                  {{ getStatusLabel(o.status) }}
                </span>
              </div>

              @if (o.status === 'CANCELLED') {
                <div class="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-3">
                  <span class="w-7 h-7 rounded-full bg-rose-600 text-white text-xs font-bold flex items-center justify-center shrink-0">✕</span>
                  <div>
                    <p class="font-bold">Pedido cancelado</p>
                    @if (cancelReason()) {
                      <p class="mt-0.5 text-[11px] opacity-90">{{ cancelReason() }}</p>
                    }
                  </div>
                </div>
              } @else {
                <div class="space-y-0">
                  @for (step of normalFlow; track step.status; let idx = $index; let last = $last) {
                    @let visual = getStepVisualState(step.status, o.status);
                    @let entry = getHistoryEntry(step.status);
                    <div class="flex gap-3">
                      <div class="flex flex-col items-center">
                        <div
                          class="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border-2 shrink-0 transition-all"
                          [class.bg-emerald-600]="visual === 'done'"
                          [class.border-emerald-600]="visual === 'done'"
                          [class.text-white]="visual === 'done'"
                          [class.bg-sky-700]="visual === 'current'"
                          [class.border-sky-700]="visual === 'current'"
                          [class.text-white]="visual === 'current'"
                          [class.ring-4]="visual === 'current'"
                          [class.ring-sky-500/20]="visual === 'current'"
                          [class.bg-slate-200]="visual === 'skipped'"
                          [class.dark:bg-slate-700]="visual === 'skipped'"
                          [class.border-slate-300]="visual === 'skipped'"
                          [class.dark:border-slate-600]="visual === 'skipped'"
                          [class.text-slate-500]="visual === 'skipped'"
                          [class.dark:text-slate-400]="visual === 'skipped'"
                          [class.bg-white]="visual === 'upcoming'"
                          [class.dark:bg-slate-800]="visual === 'upcoming'"
                          [class.border-slate-300]="visual === 'upcoming'"
                          [class.dark:border-slate-600]="visual === 'upcoming'"
                          [class.text-slate-400]="visual === 'upcoming'">
                          @if (visual === 'done') {
                            ✓
                          } @else if (visual === 'skipped') {
                            –
                          } @else {
                            {{ idx + 1 }}
                          }
                        </div>
                        @if (!last) {
                          <div
                            class="w-0.5 flex-1 min-h-[18px] my-0.5"
                            [class.bg-emerald-500]="visual === 'done'"
                            [class.bg-slate-200]="visual !== 'done'"
                            [class.dark:bg-slate-700]="visual !== 'done'">
                          </div>
                        }
                      </div>

                      <div class="flex-1 min-w-0" [class.pb-3.5]="!last">
                        <div class="flex flex-wrap items-baseline justify-between gap-x-2">
                          <span
                            class="text-xs font-bold leading-snug"
                            [class.text-slate-900]="visual === 'done' || visual === 'current'"
                            [class.dark:text-white]="visual === 'done' || visual === 'current'"
                            [class.text-slate-500]="visual === 'skipped'"
                            [class.dark:text-slate-400]="visual === 'skipped'"
                            [class.text-slate-400]="visual === 'upcoming'">
                            {{ step.label }}
                          </span>
                          @if (entry) {
                            <span class="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                              {{ entry.changedAt | date:'dd/MM HH:mm' }}
                            </span>
                          } @else if (visual === 'skipped') {
                            <span class="text-[10px] italic text-slate-400 dark:text-slate-500">Omitido</span>
                          }
                        </div>
                        @if (entry) {
                          <p class="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5 truncate" [title]="formatHistoryMeta(entry)">
                            {{ formatHistoryMeta(entry) }}
                          </p>
                        } @else if (visual === 'current') {
                          <p class="text-[11px] text-sky-700 dark:text-sky-300 leading-snug mt-0.5">{{ step.description }}</p>
                        }
                      </div>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- 3. Productos del Pedido -->
            <div class="glass-card rounded-3xl overflow-hidden">
              <div class="px-5 py-3.5 border-b border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between">
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">Productos del pedido</h2>
                <span class="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  {{ o.items.length }} {{ o.items.length === 1 ? 'ítem' : 'ítems' }}
                </span>
              </div>

              <div class="divide-y divide-slate-200/60 dark:divide-slate-700/60">
                @for (item of o.items; track item.id) {
                  <div class="px-5 py-3.5 flex items-center gap-3.5">
                    <div class="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 overflow-hidden shrink-0 flex items-center justify-center">
                      @if (item.imageUrl) {
                        <img [src]="resolveMediaUrl(item.imageUrl)" [alt]="item.name || item.itemName" class="w-full h-full object-cover" />
                      } @else {
                        <svg class="w-5 h-5 text-slate-400 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
                        </svg>
                      }
                    </div>
                    <div class="flex-1 min-w-0">
                      <span class="text-[10px] font-mono font-bold text-sky-700 dark:text-sky-300">{{ item.code || item.itemCode }}</span>
                      <h3 class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">{{ item.name || item.itemName }}</h3>
                      <div class="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-2.5 gap-y-0.5">
                        <span>{{ item.quantity }} {{ item.uom || item.itemUom }}</span>
                        <span>· {{ (item.unitPrice ?? 0) | number:'1.2-2' }} c/u</span>
                        <span>· Req. {{ item.requiredDate | date:'dd/MM/yyyy' }}</span>
                      </div>
                    </div>
                    <div class="text-right shrink-0">
                      <span class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {{ (item.subtotal ?? 0) | number:'1.2-2' }}
                      </span>
                      <span class="block text-[10px] text-slate-400 font-mono">{{ o.currency || 'BOB' }}</span>
                    </div>
                  </div>
                }
              </div>

              <div class="px-5 py-3 bg-slate-50/80 dark:bg-slate-800/60 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between">
                <span class="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Total comercial</span>
                <span class="text-base font-extrabold text-sky-800 dark:text-sky-300 tabular-nums">
                  {{ (o.totalAmount ?? 0) | number:'1.2-2' }} {{ o.currency || 'BOB' }}
                </span>
              </div>

              @if (o.notes) {
                <div class="px-5 py-3 border-t border-slate-200/70 dark:border-slate-700/70 text-[11px] text-slate-600 dark:text-slate-300">
                  <strong class="text-slate-800 dark:text-slate-200">Notas:</strong> {{ o.notes }}
                </div>
              }
            </div>
          </div>

          <!-- ═══ COLUMNA LATERAL (DERECHA, ~40%, STICKY) ═══ -->
          <div class="lg:col-span-5 lg:sticky lg:top-24 space-y-5">

            <!-- 1. Resumen de Pago -->
            <div class="glass-card rounded-3xl p-5 space-y-4">
              <div class="flex items-start justify-between gap-2 border-b border-slate-200/70 dark:border-slate-700/70 pb-3">
                <div>
                  <h2 class="text-sm font-bold text-slate-900 dark:text-white">Resumen de pago</h2>
                  <p class="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    {{ methodLabel(o.paymentMethod) }}
                    @if (o.paidAt) { · {{ o.paidAt | date:'dd/MM/yyyy HH:mm' }} }
                  </p>
                </div>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0" [ngClass]="getPaymentBadgeClass(o.paymentStatus)">
                  {{ getPaymentLabel(o.paymentStatus) }}
                </span>
              </div>

              @if (o.paymentReference && !o.cardLast4) {
                <div class="text-xs flex justify-between items-center text-slate-600 dark:text-slate-300">
                  <span>Referencia</span>
                  <span class="font-mono font-bold text-slate-900 dark:text-white">{{ o.paymentReference }}</span>
                </div>
              }

              @if (o.cardLast4) {
                <div class="p-3.5 rounded-2xl bg-emerald-50/75 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-3 text-xs">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="px-2 py-1 rounded-lg bg-slate-900 text-white font-bold text-[10px] tracking-wider shrink-0">
                      {{ o.cardBrand || 'CARD' }}
                    </span>
                    <div class="min-w-0">
                      <div class="font-mono font-bold text-slate-900 dark:text-white truncate">•••• {{ o.cardLast4 }}</div>
                      @if (o.paymentAuthorizationCode) {
                        <div class="text-[10px] text-emerald-800 dark:text-emerald-300 font-mono truncate">
                          Auth: {{ o.paymentAuthorizationCode }}
                        </div>
                      }
                    </div>
                  </div>
                  <span class="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                    {{ o.paymentStatus === 'REFUNDED' ? 'Reembolsado' : 'Aprobado' }}
                  </span>
                </div>
              }

              @if (o.paymentMethod === 'CASH_ON_DELIVERY' && o.paymentStatus !== 'PAID' && o.paymentStatus !== 'REFUNDED') {
                <div class="p-3.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
                  <p class="font-bold text-slate-900 dark:text-white">Efectivo al momento de la entrega</p>
                  <p class="text-[11px] mt-0.5">Monto a abonar: <strong>{{ (o.totalAmount ?? 0) | number:'1.2-2' }} {{ o.currency || 'BOB' }}</strong></p>
                </div>
              }

              @if (o.paymentReceiptUrl) {
                <div class="flex items-center gap-3 text-xs">
                  <a [href]="resolveMediaUrl(o.paymentReceiptUrl)" target="_blank" rel="noopener"
                     class="w-16 h-16 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-600 bg-white shrink-0 shadow-sm hover:ring-2 hover:ring-sky-500 transition-all">
                    <img [src]="resolveMediaUrl(o.paymentReceiptUrl)" alt="Comprobante de pago" class="w-full h-full object-cover" />
                  </a>
                  <div class="space-y-0.5 min-w-0">
                    <p class="font-bold text-slate-900 dark:text-white">Comprobante adjunto</p>
                    <a [href]="resolveMediaUrl(o.paymentReceiptUrl)" target="_blank" rel="noopener" class="text-[11px] text-sky-700 dark:text-sky-300 font-semibold underline inline-block">
                      Ver imagen completa ↗
                    </a>
                    @if (o.paymentNotes) {
                      <p class="text-[11px] text-slate-500 dark:text-slate-400 italic truncate">{{ o.paymentNotes }}</p>
                    }
                  </div>
                </div>
              }

              @if (o.status !== 'CANCELLED' && o.status !== 'REFUNDED' && (o.paymentStatus === 'PENDING_PAYMENT' || o.paymentStatus === 'REJECTED')) {
                <div class="p-4 rounded-2xl glass-subcard space-y-3 text-xs">
                  <h3 class="font-bold text-slate-900 dark:text-white">
                    {{ o.paymentStatus === 'REJECTED' ? 'Reintentar pago' : 'Completar pago' }}
                  </h3>

                  @if (paymentError()) {
                    <div class="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-[11px]">{{ paymentError() }}</div>
                  }
                  @if (paymentSuccess()) {
                    <div class="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-200 text-[11px]">{{ paymentSuccess() }}</div>
                  }

                  <div class="flex flex-wrap gap-1.5">
                    @for (m of availableMethods(); track m) {
                      <button
                        type="button"
                        (click)="selectedMethod.set(m)"
                        class="px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors"
                        [class.bg-sky-700]="selectedMethod() === m"
                        [class.text-white]="selectedMethod() === m"
                        [class.border-sky-700]="selectedMethod() === m"
                        [class.text-slate-700]="selectedMethod() !== m"
                        [class.dark:text-slate-200]="selectedMethod() !== m"
                        [class.border-slate-300]="selectedMethod() !== m"
                        [class.dark:border-slate-600]="selectedMethod() !== m">
                        {{ methodLabel(m) }}
                      </button>
                    }
                  </div>

                  @if (selectedMethod() === 'QR_BANK' || selectedMethod() === 'BANK_TRANSFER') {
                    <div class="space-y-2.5">
                      @if (selectedMethod() === 'QR_BANK' && paymentConfig()?.qrUrl) {
                        <div class="text-center space-y-1.5">
                          <div class="w-36 h-36 mx-auto bg-white rounded-2xl border border-slate-200 overflow-hidden p-2">
                            <img [src]="resolveMediaUrl(paymentConfig()!.qrUrl!)" alt="QR de cobro de la tienda" class="w-full h-full object-contain" />
                          </div>
                          <a [href]="resolveMediaUrl(paymentConfig()!.qrUrl!)" download="qr-tienda" class="text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:underline">
                            Descargar QR
                          </a>
                        </div>
                      }
                      @if (paymentConfig()?.bankName || paymentConfig()?.accountNumber) {
                        <div class="text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                          @if (paymentConfig()?.bankName) { <div><strong>Banco:</strong> {{ paymentConfig()!.bankName }}</div> }
                          @if (paymentConfig()?.accountNumber) { <div><strong>Cuenta:</strong> <span class="font-mono">{{ paymentConfig()!.accountNumber }}</span></div> }
                          @if (paymentConfig()?.accountHolder) { <div><strong>Titular:</strong> {{ paymentConfig()!.accountHolder }}</div> }
                        </div>
                      }
                      <div>
                        <label class="block text-[11px] font-semibold mb-1">N° de referencia</label>
                        <input type="text" [(ngModel)]="paymentReferenceInput" placeholder="Ej. TRX-984512" class="glass-input w-full px-3 py-2 rounded-xl text-xs font-mono" />
                      </div>
                      <div>
                        <label class="block text-[11px] font-semibold mb-1">Comprobante (JPG/PNG/WEBP)</label>
                        <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onReceiptSelected($event)" class="block w-full text-[11px]" />
                        @if (receiptPreviewUrl()) {
                          <img [src]="receiptPreviewUrl()" alt="Vista previa comprobante" class="mt-2 w-full max-h-32 object-contain rounded-xl border border-slate-300 bg-white" />
                        }
                      </div>
                    </div>
                  } @else if (selectedMethod() === 'GATEWAY_CARD') {
                    <div class="grid grid-cols-2 gap-2.5">
                      <div class="col-span-2">
                        <label class="block text-[11px] font-semibold mb-1">Número de tarjeta</label>
                        <input type="text" [(ngModel)]="cardNumberInput" (input)="formatCardInput($event)" placeholder="4532 0150 9821 4412" class="glass-input w-full px-3 py-2 rounded-xl font-mono text-xs" />
                      </div>
                      <div class="col-span-2">
                        <label class="block text-[11px] font-semibold mb-1">Titular</label>
                        <input type="text" [(ngModel)]="cardHolderInput" placeholder="Nombre del titular" class="glass-input w-full px-3 py-2 rounded-xl uppercase text-xs" />
                      </div>
                      <div>
                        <label class="block text-[11px] font-semibold mb-1">Vencimiento</label>
                        <input type="text" [(ngModel)]="cardExpiryInput" (input)="formatExpiryInput($event)" maxlength="5" placeholder="08/29" class="glass-input w-full px-3 py-2 rounded-xl font-mono text-xs" />
                      </div>
                      <div>
                        <label class="block text-[11px] font-semibold mb-1">CVV</label>
                        <input type="password" [(ngModel)]="cardCvvInput" maxlength="4" placeholder="123" class="glass-input w-full px-3 py-2 rounded-xl font-mono text-xs" />
                      </div>
                    </div>
                  } @else {
                    <p class="text-[11px] text-slate-600 dark:text-slate-300">Pagarás en efectivo al momento de la entrega.</p>
                  }

                  <button
                    type="button"
                    (click)="submitRetryPayment()"
                    [disabled]="submittingPayment()"
                    class="w-full py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold disabled:opacity-50">
                    {{ submittingPayment() ? 'Procesando...' : 'Confirmar pago' }}
                  </button>
                </div>
              }
            </div>

            <!-- 2. Factura Electrónica -->
            <div class="glass-card rounded-3xl p-5 space-y-3.5">
              <div class="border-b border-slate-200/70 dark:border-slate-700/70 pb-2.5">
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">Factura electrónica</h2>
                <p class="text-[11px] text-slate-600 dark:text-slate-400">Descarga en PDF o envíala por correo.</p>
              </div>

              @if (o.latestInvoice; as inv) {
                <div class="px-3.5 py-2.5 rounded-2xl glass-subcard text-xs space-y-0.5">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-mono font-bold text-slate-900 dark:text-white">{{ inv.invoiceNumber }}</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                          [ngClass]="inv.status === 'SENT' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200' : 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200'">
                      {{ inv.status === 'SENT' ? 'Enviada' : 'Generada' }}
                    </span>
                  </div>
                  <p class="text-[11px] text-slate-600 dark:text-slate-400 truncate">{{ inv.recipientEmail }}</p>
                </div>
              }

              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  (click)="downloadInvoicePdf()"
                  [disabled]="downloadingPdf()"
                  class="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white/85 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold disabled:opacity-50 whitespace-nowrap">
                  {{ downloadingPdf() ? 'Generando...' : 'Descargar PDF' }}
                </button>
                <button
                  type="button"
                  (click)="openInvoiceModal()"
                  class="flex-1 px-3.5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap">
                  Enviar por correo
                </button>
              </div>
            </div>

            <!-- 3. Ubicación de la Tienda (Mini-mapa SOLO si hay coordenadas manuales) -->
            <div class="glass-card rounded-3xl p-5 space-y-3">
              <div class="border-b border-slate-200/70 dark:border-slate-700/70 pb-2.5">
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">Ubicación de la tienda</h2>
                <p class="text-[11px] text-slate-600 dark:text-slate-400">{{ o.organizationName || 'Tienda' }}</p>
              </div>

              @if (o.organizationAddress) {
                <p class="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{{ o.organizationAddress }}</p>
              } @else if (!hasManualLocation(o)) {
                <p class="text-xs text-slate-500 dark:text-slate-400 italic">La tienda no registró dirección ni ubicación.</p>
              }

              @if (hasManualLocation(o)) {
                <app-store-location-map
                  mode="view"
                  heightClass="h-44"
                  [latitude]="o.organizationLatitude"
                  [longitude]="o.organizationLongitude"
                  [storeName]="o.organizationName || 'Tienda'"
                  [address]="o.organizationAddress" />
              }
            </div>
          </div>
        </div>
      }
    </div>

    <!-- Modal Cancelar Pedido -->
    @if (cancelModalOpen()) {
      <div class="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4">
        <div class="glass-modal modal-enter rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
          <h3 class="text-base font-bold text-slate-900 dark:text-white">¿Deseas cancelar este pedido?</h3>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            Esta acción no se puede deshacer. Se notificará a la empresa para detener la preparación.
          </p>
          <div>
            <label for="cancel-reason" class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Motivo (opcional)</label>
            <textarea id="cancel-reason" [(ngModel)]="cancelReasonInput" rows="2" placeholder="Ej. Cambio de planes..." class="glass-input w-full text-xs p-2.5 rounded-xl"></textarea>
          </div>
          <div class="flex items-center justify-end gap-2 pt-2">
            <button type="button" (click)="closeCancelModal()" class="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200">Volver</button>
            <button type="button" (click)="confirmCancel()" [disabled]="cancelling()" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-40">
              {{ cancelling() ? 'Cancelando...' : 'Confirmar cancelación' }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Modal Reportar Incidencia / Cambio o Reversión -->
    @if (disputeModalOpen()) {
      <div class="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4">
        <div class="glass-modal modal-enter rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-white">Reportar problema con el pedido</h3>
            <p class="text-xs text-slate-600 dark:text-slate-400 mt-0.5">Describe lo ocurrido para que la tienda evalúe un cambio o reversión de venta.</p>
          </div>
          <div class="space-y-3 text-xs">
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-200 mb-1.5">¿Qué solución solicitas?</label>
              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  (click)="disputeType.set('EXCHANGE')"
                  class="px-3 py-2 rounded-xl border font-bold transition-colors"
                  [ngClass]="disputeType() === 'EXCHANGE' ? 'bg-violet-700 text-white border-violet-700' : 'border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200'">
                  Cambio de producto
                </button>
                <button
                  type="button"
                  (click)="disputeType.set('REFUND')"
                  class="px-3 py-2 rounded-xl border font-bold transition-colors"
                  [ngClass]="disputeType() === 'REFUND' ? 'bg-rose-700 text-white border-rose-700' : 'border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200'">
                  Reversión / Reembolso
                </button>
              </div>
            </div>
            <div>
              <label class="block font-semibold text-slate-700 dark:text-slate-200 mb-1">Motivo detallado *</label>
              <textarea [(ngModel)]="disputeReasonInput" rows="3" placeholder="Ej. Producto defectuoso, incompleto o no llegó..." class="glass-input w-full text-xs p-2.5 rounded-xl"></textarea>
            </div>
            @if (disputeError()) {
              <p class="text-rose-600 font-semibold">{{ disputeError() }}</p>
            }
          </div>
          <div class="flex items-center justify-end gap-2 pt-2">
            <button type="button" (click)="disputeModalOpen.set(false)" class="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200">Cancelar</button>
            <button type="button" (click)="submitDispute()" [disabled]="submittingDispute()" class="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold disabled:opacity-40">
              {{ submittingDispute() ? 'Enviando...' : 'Enviar solicitud' }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Modal Envío de Factura por Correo -->
    @if (invoiceModalOpen()) {
      <div class="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4">
        <div class="glass-modal modal-enter rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
          <div>
            <h3 class="text-base font-bold text-slate-900 dark:text-white">Enviar factura electrónica</h3>
            <p class="text-xs text-slate-600 dark:text-slate-400 mt-0.5">Elige dónde quieres recibir tu factura en formato PDF.</p>
          </div>

          <div class="space-y-3 text-xs">
            <label class="flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors"
                   [ngClass]="invoiceEmailMode() === 'REGISTERED' ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/40' : 'border-slate-300 dark:border-slate-700'">
              <input type="radio" name="invoiceMode" value="REGISTERED" [checked]="invoiceEmailMode() === 'REGISTERED'" (change)="invoiceEmailMode.set('REGISTERED')" class="mt-0.5" />
              <div class="min-w-0">
                <p class="font-bold text-slate-900 dark:text-white">Enviar a mi correo registrado</p>
                <p class="text-slate-600 dark:text-slate-300 font-mono truncate mt-0.5">{{ registeredEmail() || 'Sin correo registrado' }}</p>
              </div>
            </label>

            <label class="flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors"
                   [ngClass]="invoiceEmailMode() === 'OTHER' ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/40' : 'border-slate-300 dark:border-slate-700'">
              <input type="radio" name="invoiceMode" value="OTHER" [checked]="invoiceEmailMode() === 'OTHER'" (change)="invoiceEmailMode.set('OTHER')" class="mt-0.5" />
              <div class="flex-1 min-w-0">
                <p class="font-bold text-slate-900 dark:text-white">Enviar a otro correo electrónico</p>
                <p class="text-slate-500 dark:text-slate-400 mt-0.5">Ideal para contabilidad o correo empresarial.</p>
              </div>
            </label>

            @if (invoiceEmailMode() === 'OTHER') {
              <div class="space-y-2.5 pl-1">
                <div>
                  <label class="block font-semibold text-slate-700 dark:text-slate-200 mb-1">Correo electrónico de destino *</label>
                  <input type="email" [(ngModel)]="invoiceOtherEmail" placeholder="facturacion@empresa.com" class="glass-input w-full px-3 py-2 rounded-xl text-xs" />
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 dark:text-slate-200 mb-1">Confirmar correo electrónico *</label>
                  <input type="email" [(ngModel)]="invoiceConfirmEmail" placeholder="Repite el correo para verificarlo" class="glass-input w-full px-3 py-2 rounded-xl text-xs" />
                </div>
              </div>
            }

            @if (invoiceFeedbackError()) {
              <div class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-semibold">
                {{ invoiceFeedbackError() }}
              </div>
            }
            @if (invoiceFeedbackSuccess()) {
              <div class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-semibold">
                {{ invoiceFeedbackSuccess() }}
              </div>
            }
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
            <button type="button" (click)="downloadInvoicePdf()" [disabled]="downloadingPdf()" class="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-800 dark:text-slate-100">
              Descargar PDF
            </button>
            <div class="flex items-center gap-2">
              <button type="button" (click)="invoiceModalOpen.set(false)" class="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200">
                Cerrar
              </button>
              <button type="button" (click)="submitSendInvoice()" [disabled]="sendingInvoice()" class="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold disabled:opacity-40">
                {{ sendingInvoice() ? 'Enviando...' : 'Enviar factura' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ClientOrderDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly orderService = inject(ClientOrderService);
  private readonly auth = inject(AuthService);
  protected readonly resolveMediaUrl = resolveMediaUrl;

  protected readonly order = signal<CustomerOrderDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly refreshing = signal(false);
  protected readonly lastUpdated = signal<Date | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly actionMessage = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);

  protected readonly cancelModalOpen = signal(false);
  protected readonly cancelling = signal(false);
  protected cancelReasonInput = '';

  protected readonly confirmingReceipt = signal(false);
  protected readonly disputeModalOpen = signal(false);
  protected readonly submittingDispute = signal(false);
  protected readonly disputeType = signal<'EXCHANGE' | 'REFUND'>('EXCHANGE');
  protected readonly disputeError = signal<string | null>(null);
  protected disputeReasonInput = '';

  protected readonly invoiceModalOpen = signal(false);
  protected readonly invoiceEmailMode = signal<'REGISTERED' | 'OTHER'>('REGISTERED');
  protected readonly sendingInvoice = signal(false);
  protected readonly downloadingPdf = signal(false);
  protected readonly invoiceFeedbackError = signal<string | null>(null);
  protected readonly invoiceFeedbackSuccess = signal<string | null>(null);
  protected invoiceOtherEmail = '';
  protected invoiceConfirmEmail = '';
  private invoicePromptPending = false;

  protected readonly registeredEmail = computed(() => this.auth.currentUser()?.email || '');

  protected readonly paymentConfig = signal<StorePaymentConfig | null>(null);
  protected readonly selectedMethod = signal<string>('CASH_ON_DELIVERY');
  protected readonly receiptFile = signal<File | null>(null);
  protected readonly receiptPreviewUrl = signal<string | null>(null);
  protected readonly submittingPayment = signal(false);
  protected readonly paymentError = signal<string | null>(null);
  protected readonly paymentSuccess = signal<string | null>(null);
  protected paymentReferenceInput = '';
  protected cardNumberInput = '';
  protected cardHolderInput = '';
  protected cardExpiryInput = '';
  protected cardCvvInput = '';

  protected readonly availableMethods = computed<string[]>(() => {
    const cfg = this.paymentConfig();
    if (!cfg) return ['CASH_ON_DELIVERY'];
    if (cfg.availablePaymentMethods?.length) return cfg.availablePaymentMethods;
    return cfg.onlinePaymentsEnabled ? (cfg.enabledMethods || ['QR_BANK', 'CASH_ON_DELIVERY']) : ['CASH_ON_DELIVERY'];
  });

  protected readonly normalFlow = [
    { status: 'REQUESTED', label: 'Pedido solicitado', description: 'Registrado y en espera de revisión por la tienda.' },
    { status: 'ACCEPTED', label: 'Pedido aceptado', description: 'La empresa validó y confirmó la orden.' },
    { status: 'PLANNED', label: 'En planificación', description: 'Incorporado en el plan de materiales y producción.' },
    { status: 'IN_PRODUCTION', label: 'En producción', description: 'Los productos están en proceso de fabricación.' },
    { status: 'READY', label: 'Listo para entrega', description: 'Productos terminados y listos para retiro o entrega.' },
    { status: 'IN_DELIVERY', label: 'En entrega / retiro', description: 'Coordinando la entrega física y confirmación mutua.' },
    { status: 'COMPLETED', label: 'Completado (Venta finalizada)', description: 'Entrega confirmada por la tienda y el cliente.' },
  ];

  private readonly flowOrder = ['REQUESTED', 'ACCEPTED', 'PLANNED', 'IN_PRODUCTION', 'READY', 'IN_DELIVERY', 'COMPLETED'];

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.invoicePromptPending = this.route.snapshot.queryParamMap.get('invoicePrompt') === '1';
    if (!id) {
      this.error.set('Identificador de pedido inválido.');
      this.loading.set(false);
      return;
    }
    this.loadDetail(id, true);

    const intervalId = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        this.loadDetail(id, false);
      }
    }, 30000);
    this.destroyRef.onDestroy(() => clearInterval(intervalId));
  }

  protected loadDetail(id: number, showFullSpinner = true): void {
    if (showFullSpinner) {
      this.loading.set(true);
    } else {
      this.refreshing.set(true);
    }
    this.orderService.getMyOrderDetail(id).subscribe({
      next: data => {
        this.order.set(data);
        this.lastUpdated.set(new Date());
        this.loading.set(false);
        this.refreshing.set(false);
        if (this.invoicePromptPending && data.paymentStatus === 'PAID') {
          this.invoicePromptPending = false;
          this.openInvoiceModal();
        }
        if (showFullSpinner && data.organizationCode) {
          this.orderService.getStorePaymentConfig(data.organizationCode).subscribe({
            next: cfg => {
              this.paymentConfig.set(cfg);
              const methods = cfg?.availablePaymentMethods?.length ? cfg.availablePaymentMethods : ['CASH_ON_DELIVERY'];
              this.selectedMethod.set(methods[0]);
            },
            error: () => {},
          });
        }
      },
      error: (err: any) => {
        this.loading.set(false);
        this.refreshing.set(false);
        if (showFullSpinner) {
          this.error.set(err.error?.error?.message || err.message || 'No se pudo cargar el pedido.');
        }
      },
    });
  }

  protected hasManualLocation(o: CustomerOrderDetail): boolean {
    return o.organizationLatitude != null && o.organizationLongitude != null &&
      Number.isFinite(Number(o.organizationLatitude)) && Number.isFinite(Number(o.organizationLongitude));
  }

  protected getStepVisualState(stepStatus: string, currentStatus: string): StepVisualState {
    const normalizedCurrent = currentStatus === 'DELIVERED' ? 'IN_DELIVERY' : currentStatus;
    const stepIdx = this.flowOrder.indexOf(stepStatus);
    const currIdx = this.flowOrder.indexOf(normalizedCurrent);

    if (stepStatus === 'COMPLETED' && normalizedCurrent === 'COMPLETED') {
      return 'done';
    }
    if (currIdx === -1) {
      return this.getHistoryEntry(stepStatus) ? 'done' : 'upcoming';
    }
    if (stepIdx === currIdx) {
      return 'current';
    }
    if (stepIdx < currIdx) {
      return this.getHistoryEntry(stepStatus) ? 'done' : 'skipped';
    }
    return 'upcoming';
  }

  protected formatHistoryMeta(entry: { changedByUsername: string | null; note: string | null }): string {
    const parts: string[] = [];
    if (entry.changedByUsername) parts.push(entry.changedByUsername);
    const note = (entry.note || '').trim();
    if (note && note.toLowerCase() !== 'cambio de estado administrativo') {
      parts.push(note);
    }
    return parts.join(' · ') || 'Actualizado';
  }

  protected canConfirmReceipt(o: CustomerOrderDetail): boolean {
    return !o.clientDeliveryConfirmed &&
      (o.status === 'READY' || o.status === 'IN_DELIVERY' || o.status === 'DELIVERED');
  }

  protected canOpenDispute(o: CustomerOrderDetail): boolean {
    return !['CANCELLED', 'REFUNDED', 'EXCHANGED', 'DISPUTED', 'EXCHANGE_REQUESTED'].includes(o.status);
  }

  protected confirmReceipt(): void {
    const o = this.order();
    if (!o) return;
    this.confirmingReceipt.set(true);
    this.actionError.set(null);
    this.orderService.confirmReceipt(o.id).subscribe({
      next: updated => {
        this.confirmingReceipt.set(false);
        this.order.set(updated);
        this.lastUpdated.set(new Date());
        this.actionMessage.set(
          updated.status === 'COMPLETED'
            ? 'Doble confirmación completada. Tu compra quedó finalizada.'
            : 'Recepción conforme registrada. Esperando confirmación de la tienda.'
        );
      },
      error: err => {
        this.confirmingReceipt.set(false);
        this.actionError.set(err?.error?.error?.message || 'No se pudo confirmar la recepción.');
      },
    });
  }

  protected openDisputeModal(): void {
    this.disputeType.set('EXCHANGE');
    this.disputeReasonInput = '';
    this.disputeError.set(null);
    this.disputeModalOpen.set(true);
  }

  protected submitDispute(): void {
    const o = this.order();
    if (!o) return;
    const reason = this.disputeReasonInput.trim();
    if (!reason) {
      this.disputeError.set('Describe el motivo del problema antes de enviar.');
      return;
    }
    this.submittingDispute.set(true);
    this.disputeError.set(null);
    this.orderService.reportDispute(o.id, reason, this.disputeType()).subscribe({
      next: updated => {
        this.submittingDispute.set(false);
        this.disputeModalOpen.set(false);
        this.order.set(updated);
        this.lastUpdated.set(new Date());
        this.actionMessage.set('Incidencia registrada. La tienda revisará tu solicitud.');
      },
      error: err => {
        this.submittingDispute.set(false);
        this.disputeError.set(err?.error?.error?.message || 'No se pudo enviar la incidencia.');
      },
    });
  }

  protected openInvoiceModal(): void {
    this.invoiceEmailMode.set(this.registeredEmail() ? 'REGISTERED' : 'OTHER');
    this.invoiceOtherEmail = '';
    this.invoiceConfirmEmail = '';
    this.invoiceFeedbackError.set(null);
    this.invoiceFeedbackSuccess.set(null);
    this.invoiceModalOpen.set(true);
  }

  protected submitSendInvoice(): void {
    const o = this.order();
    if (!o) return;
    this.invoiceFeedbackError.set(null);
    this.invoiceFeedbackSuccess.set(null);

    const recipient = this.invoiceEmailMode() === 'REGISTERED'
      ? this.registeredEmail().trim()
      : this.invoiceOtherEmail.trim();
    const confirm = this.invoiceEmailMode() === 'REGISTERED'
      ? recipient
      : this.invoiceConfirmEmail.trim();

    if (!recipient || !RFC_EMAIL_REGEX.test(recipient)) {
      this.invoiceFeedbackError.set('Ingresa un correo electrónico con formato válido.');
      return;
    }
    if (this.invoiceEmailMode() === 'OTHER' && recipient.toLowerCase() !== confirm.toLowerCase()) {
      this.invoiceFeedbackError.set('Los correos electrónicos no coinciden. Verifica que esté bien escrito.');
      return;
    }

    this.sendingInvoice.set(true);
    this.orderService.sendInvoice(o.id, recipient, confirm).subscribe({
      next: inv => {
        this.sendingInvoice.set(false);
        this.invoiceFeedbackSuccess.set(inv?.message || `Factura ${inv?.invoiceNumber || ''} lista para ${recipient}.`);
        this.loadDetail(o.id, false);
      },
      error: err => {
        this.sendingInvoice.set(false);
        this.invoiceFeedbackError.set(err?.error?.error?.message || 'No se pudo procesar el envío de la factura.');
      },
    });
  }

  protected downloadInvoicePdf(): void {
    const o = this.order();
    if (!o) return;
    this.downloadingPdf.set(true);
    this.orderService.downloadInvoicePdf(o.id).subscribe({
      next: blob => {
        this.downloadingPdf.set(false);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${o.latestInvoice?.invoiceNumber || 'factura-' + o.orderCode}.pdf`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: () => {
        this.downloadingPdf.set(false);
        this.actionError.set('No se pudo descargar el PDF de la factura.');
      },
    });
  }

  protected methodLabel(method?: string | null): string {
    switch (method) {
      case 'QR_BANK': return 'QR Bancario';
      case 'BANK_TRANSFER': return 'Transferencia bancaria';
      case 'GATEWAY_CARD': return 'Tarjeta';
      case 'CASH_ON_DELIVERY': return 'Efectivo contra entrega';
      default: return method || 'Por definir';
    }
  }

  protected formatCardInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const raw = input.value.replace(/\D/g, '').slice(0, 19);
    this.cardNumberInput = raw.replace(/(.{4})/g, '$1 ').trim();
    input.value = this.cardNumberInput;
  }

  protected formatExpiryInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let raw = input.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 3) raw = `${raw.slice(0, 2)}/${raw.slice(2)}`;
    this.cardExpiryInput = raw;
    input.value = raw;
  }

  protected onReceiptSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.paymentError.set('Formato no permitido. Usa JPG, PNG o WEBP.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      this.paymentError.set('El comprobante supera el límite de 25 MB.');
      return;
    }
    this.paymentError.set(null);
    this.receiptFile.set(file);
    this.receiptPreviewUrl.set(URL.createObjectURL(file));
  }

  protected submitRetryPayment(): void {
    const o = this.order();
    if (!o) return;
    this.paymentError.set(null);
    this.paymentSuccess.set(null);

    if (this.selectedMethod() === 'GATEWAY_CARD') {
      const digits = this.cardNumberInput.replace(/\D/g, '');
      if (!digits || digits.length < 13 || !passesLuhn(digits)) {
        this.paymentError.set('Ingresa un número de tarjeta válido.');
        return;
      }
      const match = /^(\d{2})\/(\d{2})$/.exec(this.cardExpiryInput.trim());
      if (!match) {
        this.paymentError.set('Ingresa el vencimiento en formato MM/AA.');
        return;
      }
      this.submittingPayment.set(true);
      this.orderService.processCardPayment(o.id, {
        cardNumber: digits,
        cardHolderName: this.cardHolderInput.trim(),
        expiryMonth: parseInt(match[1], 10),
        expiryYear: 2000 + parseInt(match[2], 10),
        cvv: this.cardCvvInput.trim(),
      }).subscribe({
        next: updated => {
          this.submittingPayment.set(false);
          this.order.set(updated);
          this.paymentSuccess.set('Pago con tarjeta aprobado exitosamente.');
          this.openInvoiceModal();
        },
        error: err => {
          this.submittingPayment.set(false);
          this.paymentError.set(err?.error?.error?.message || 'Error al procesar la tarjeta.');
        },
      });
      return;
    }

    this.submittingPayment.set(true);
    this.orderService.submitOrderPayment(o.id, {
      paymentMethod: this.selectedMethod(),
      reference: this.paymentReferenceInput.trim() || undefined,
      receiptFile: this.receiptFile(),
    }).subscribe({
      next: updated => {
        this.submittingPayment.set(false);
        this.order.set(updated);
        this.receiptFile.set(null);
        this.receiptPreviewUrl.set(null);
        this.paymentReferenceInput = '';
        this.paymentSuccess.set(
          updated.paymentStatus === 'PENDING_ON_DELIVERY'
            ? 'Confirmado: pagarás en efectivo al recibir tu pedido.'
            : 'Comprobante enviado correctamente. Quedará en revisión por la empresa.'
        );
      },
      error: (err: any) => {
        this.submittingPayment.set(false);
        this.paymentError.set(err?.error?.error?.message || err?.error?.message || 'Error al registrar el pago.');
      },
    });
  }

  protected canCancel(status: string): boolean {
    return status === 'REQUESTED' || status === 'ACCEPTED';
  }

  protected getHistoryEntry(status: string) {
    const h = this.order()?.statusHistory || this.order()?.history || [];
    return [...h].reverse().find(item => item.toStatus === status);
  }

  protected cancelReason(): string | null {
    const h = this.order()?.statusHistory || this.order()?.history || [];
    return h.find(item => item.toStatus === 'CANCELLED')?.note || null;
  }

  protected openCancelModal(): void {
    this.cancelReasonInput = '';
    this.cancelModalOpen.set(true);
  }

  protected closeCancelModal(): void {
    this.cancelModalOpen.set(false);
  }

  protected confirmCancel(): void {
    const o = this.order();
    if (!o) return;
    this.cancelling.set(true);
    this.orderService.cancelMyOrder(o.id, this.cancelReasonInput.trim() || undefined).subscribe({
      next: updated => {
        this.cancelling.set(false);
        this.cancelModalOpen.set(false);
        this.order.set(updated);
      },
      error: (err: any) => {
        this.cancelling.set(false);
        this.actionError.set(err.error?.error?.message || err.message || 'Error al cancelar el pedido.');
      },
    });
  }

  protected getPaymentLabel(status?: string | null): string {
    switch (status) {
      case 'PAID': return 'Pagado';
      case 'PAYMENT_SUBMITTED': return 'Comprobante en revisión';
      case 'PENDING_ON_DELIVERY': return 'Efectivo contra entrega';
      case 'REFUNDED': return 'Reembolsado';
      case 'REJECTED': return 'Pago rechazado';
      default: return 'Pendiente de pago';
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
}
