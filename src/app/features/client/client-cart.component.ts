import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ClientOrderService, CartItem } from '../../core/services/client-order.service';
import { AuthService } from '../../auth/auth.service';
import { StorePaymentConfig } from '../../models/public.models';
import { formatItemCurrency } from '../../models/item.models';
import { resolveMediaUrl } from '../../core/utils/media.utils';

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

function detectBrand(digits: string): 'VISA' | 'MASTERCARD' | 'AMEX' | 'CARD' {
  if (digits.startsWith('4')) return 'VISA';
  if (/^5[1-5]/.test(digits) || /^2(22[1-9]|2[3-9]\d|[3-6]\d{2}|7[01]\d|720)/.test(digits)) return 'MASTERCARD';
  if (digits.startsWith('34') || digits.startsWith('37')) return 'AMEX';
  return 'CARD';
}

@Component({
  selector: 'app-client-cart',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  template: `
    <div class="max-w-6xl mx-auto space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Tu carrito y pago</h1>
          <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            @if (paymentConfig()?.organizationName) {
              Comprando en <strong class="text-slate-900 dark:text-white">{{ paymentConfig()!.organizationName }}</strong> ·
            }
            Confirma cantidades, fecha requerida y método de pago.
          </p>
        </div>
        <a routerLink="/negocios" class="text-xs text-sky-700 dark:text-sky-400 hover:underline font-semibold whitespace-nowrap">
          Seguir explorando negocios
        </a>
      </div>

      @if (errorMessage()) {
        <div role="alert" class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between gap-3">
          <span>{{ errorMessage() }}</span>
          <button type="button" (click)="errorMessage.set(null)" class="font-bold px-2 py-0.5 rounded hover:bg-rose-100 dark:hover:bg-rose-900">Cerrar</button>
        </div>
      }

      @if (orderService.cart().length === 0) {
        <div class="p-14 text-center glass-card rounded-3xl space-y-4">
          <div class="w-16 h-16 rounded-2xl bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center mx-auto">
            <svg class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
            </svg>
          </div>
          <h2 class="text-lg font-bold text-slate-900 dark:text-white">Tu carrito está vacío</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Explora el catálogo de negocios y agrega productos para realizar tu pedido.
          </p>
          <a routerLink="/negocios" class="inline-flex px-5 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold shadow-sm transition-colors">
            Explorar negocios
          </a>
        </div>
      } @else {
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <!-- COLUMNA IZQUIERDA (7): Productos y Datos de Entrega -->
          <div class="lg:col-span-7 space-y-5">
            <!-- Tarjetas de Productos -->
            <div class="space-y-3">
              <div class="flex items-center justify-between px-1">
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">Productos ({{ orderService.cartCount() }})</h2>
                <button type="button" (click)="orderService.clearCart()" class="text-xs text-slate-500 hover:text-rose-600 font-medium">
                  Vaciar carrito
                </button>
              </div>

              @for (item of orderService.cart(); track item.itemId) {
                <div class="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4">
                  <!-- Imagen grande -->
                  <div class="w-full sm:w-28 h-28 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden shrink-0 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center">
                    @if (item.imageUrl) {
                      <img [src]="resolveMediaUrl(item.imageUrl)" [alt]="item.name" class="w-full h-full object-cover" />
                    } @else {
                      <svg class="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.4">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
                      </svg>
                    }
                  </div>

                  <!-- Detalles -->
                  <div class="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div class="flex items-start justify-between gap-3">
                      <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="text-[11px] font-mono font-semibold text-sky-700 dark:text-sky-400">{{ item.code }}</span>
                          @if (item.availabilityStatus === 'BACKORDER') {
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800">
                              Por encargo
                            </span>
                          } @else if (item.availabilityStatus === 'LOW_STOCK') {
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-200 border border-amber-200 dark:border-amber-800">
                              Pocas unidades
                            </span>
                          } @else {
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800">
                              En stock
                            </span>
                          }
                        </div>
                        <h3 class="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate mt-1">{{ item.name }}</h3>
                        <p class="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                          {{ formatCurrency(item.salePrice, item.saleCurrency) }} c/u
                        </p>
                      </div>

                      <div class="text-right shrink-0">
                        <div class="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                          {{ formatCurrency(item.salePrice * item.quantity, item.saleCurrency) }}
                        </div>
                        <button type="button" (click)="removeItem(item.itemId)" class="text-[11px] text-slate-400 hover:text-rose-600 mt-1 font-medium">
                          Quitar
                        </button>
                      </div>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                      <div class="flex items-center gap-2">
                        <label class="text-[11px] font-medium text-slate-600 dark:text-slate-400">Fecha requerida:</label>
                        <input
                          type="date"
                          [min]="todayStr"
                          [value]="item.requiredDate"
                          (change)="onDateChange(item.itemId, $event)"
                          class="glass-input text-xs px-2.5 py-1 rounded-lg font-mono" />
                      </div>

                      <div class="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-600 bg-white/80 dark:bg-slate-900 overflow-hidden">
                        <button type="button" (click)="decrement(item)" class="w-8 h-8 flex items-center justify-center font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Disminuir">−</button>
                        <span class="w-10 text-center text-xs font-bold tabular-nums text-slate-900 dark:text-white">{{ item.quantity }}</span>
                        <button type="button" (click)="increment(item)" class="w-8 h-8 flex items-center justify-center font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Aumentar">+</button>
                      </div>
                    </div>
                  </div>
                </div>
              }
            </div>

            <!-- Datos de Entrega -->
            <div class="glass-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div>
                <h2 class="text-sm font-bold text-slate-900 dark:text-white">Dirección y notas de entrega</h2>
                <p class="text-xs text-slate-500 dark:text-slate-400">Indica dónde recibirás tu pedido o cualquier instrucción especial.</p>
              </div>
              <form [formGroup]="checkoutForm" class="space-y-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Dirección de entrega</label>
                  <textarea formControlName="deliveryAddress" rows="2" placeholder="Ej. Av. Banzer Km 5, Edificio..." class="glass-input w-full text-xs p-3 rounded-xl"></textarea>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Notas para la tienda (opcional)</label>
                  <input type="text" formControlName="notes" placeholder="Ej. Entregar por la tarde, tocar timbre..." class="glass-input w-full text-xs px-3 py-2.5 rounded-xl" />
                </div>
              </form>
            </div>
          </div>

          <!-- COLUMNA DERECHA (5): Sticky Resumen Financiero + Métodos de Pago -->
          <div class="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div class="glass-card rounded-2xl p-5 sm:p-6 space-y-5">
              <div class="border-b border-slate-200/70 dark:border-slate-700/70 pb-4">
                <h2 class="text-base font-bold text-slate-900 dark:text-white">Resumen del pedido</h2>
                <div class="mt-3 space-y-2 text-xs">
                  <div class="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Productos distintos</span>
                    <span class="font-semibold tabular-nums">{{ orderService.cart().length }}</span>
                  </div>
                  <div class="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Unidades totales</span>
                    <span class="font-semibold tabular-nums">{{ orderService.cartCount() }}</span>
                  </div>
                  <div class="flex justify-between text-base font-extrabold text-slate-900 dark:text-white pt-2 border-t border-slate-200/70 dark:border-slate-700/70 tabular-nums">
                    <span>Total a pagar</span>
                    <span class="text-sky-800 dark:text-sky-300">{{ formatCurrency(orderService.cartTotal(), orderService.cartCurrency()) }}</span>
                  </div>
                </div>
              </div>

              <!-- Aviso cuando la tienda no tiene pagos online configurados -->
              @if (!onlinePaymentsEnabled() && paymentConfig()) {
                <div class="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs">
                  <p class="font-bold">Pago solo en efectivo contra entrega</p>
                  <p class="text-[11px] mt-0.5 opacity-90">
                    Esta tienda aún no habilitó pagos online (QR abierto y cuenta destino). Pagarás al momento de recibir tu pedido.
                  </p>
                </div>
              }

              <!-- Selector visual de métodos -->
              <div class="space-y-2">
                <label class="block text-xs font-bold text-slate-800 dark:text-slate-100">Método de pago</label>
                <div class="grid grid-cols-1 gap-2">
                  @for (m of availableMethods(); track m) {
                    <button
                      type="button"
                      (click)="selectedMethod.set(m)"
                      class="w-full text-left px-3.5 py-3 rounded-xl border transition-all flex items-center justify-between gap-2"
                      [class.bg-sky-700]="selectedMethod() === m"
                      [class.text-white]="selectedMethod() === m"
                      [class.border-sky-700]="selectedMethod() === m"
                      [class.shadow-sm]="selectedMethod() === m"
                      [class.bg-white/60]="selectedMethod() !== m"
                      [class.dark:bg-slate-900/60]="selectedMethod() !== m"
                      [class.text-slate-800]="selectedMethod() !== m"
                      [class.dark:text-slate-200]="selectedMethod() !== m"
                      [class.border-slate-300]="selectedMethod() !== m"
                      [class.dark:border-slate-700]="selectedMethod() !== m">
                      <div>
                        <div class="text-xs font-bold">{{ methodLabel(m) }}</div>
                        <div class="text-[11px] opacity-80">{{ methodHint(m) }}</div>
                      </div>
                      <span class="w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0"
                            [class.border-white]="selectedMethod() === m"
                            [class.border-slate-400]="selectedMethod() !== m">
                        @if (selectedMethod() === m) {
                          <span class="w-2 h-2 rounded-full bg-white"></span>
                        }
                      </span>
                    </button>
                  }
                </div>
              </div>

              <!-- BLOQUE QR / TRANSFERENCIA -->
              @if (selectedMethod() === 'QR_BANK' || selectedMethod() === 'BANK_TRANSFER') {
                <div class="p-4 rounded-2xl glass-subcard space-y-3.5 text-xs">
                  @if (selectedMethod() === 'QR_BANK' && paymentConfig()?.qrUrl) {
                    <div class="text-center space-y-2">
                      <p class="font-bold text-slate-900 dark:text-white">Escanea el QR abierto de la tienda</p>
                      <button type="button" (click)="qrZoomOpen.set(true)" class="block w-44 h-44 mx-auto bg-white rounded-2xl border border-slate-200 overflow-hidden p-2 shadow-sm hover:ring-2 hover:ring-sky-500 transition-all" title="Ampliar QR">
                        <img [src]="resolveMediaUrl(paymentConfig()!.qrUrl!)" alt="QR de cobro" class="w-full h-full object-contain" />
                      </button>
                      <div class="flex items-center justify-center gap-3 text-[11px]">
                        <button type="button" (click)="qrZoomOpen.set(true)" class="font-semibold text-sky-700 dark:text-sky-400 hover:underline">
                          Ampliar QR
                        </button>
                        <a [href]="resolveMediaUrl(paymentConfig()!.qrUrl!)" download="qr-pago-tienda" class="font-semibold text-sky-700 dark:text-sky-400 hover:underline">
                          Descargar QR
                        </a>
                      </div>
                    </div>
                  }

                  @if (paymentConfig()?.bankName || paymentConfig()?.accountNumber || paymentConfig()?.cardAccount) {
                    <div class="p-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700 space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                      @if (paymentConfig()?.bankName) { <div><strong>Banco:</strong> {{ paymentConfig()!.bankName }}</div> }
                      @if (paymentConfig()?.accountNumber) { <div><strong>Cuenta:</strong> <span class="font-mono">{{ paymentConfig()!.accountNumber }}</span></div> }
                      @if (paymentConfig()?.cardAccount) { <div><strong>Tarjeta / Cuenta destino:</strong> <span class="font-mono">{{ paymentConfig()!.cardAccount }}</span></div> }
                      @if (paymentConfig()?.accountHolder) { <div><strong>Titular:</strong> {{ paymentConfig()!.accountHolder }}</div> }
                      @if (paymentConfig()?.instructions) { <div class="italic pt-1 text-slate-600 dark:text-slate-400">{{ paymentConfig()!.instructions }}</div> }
                    </div>
                  }

                  <form [formGroup]="checkoutForm" class="space-y-2.5">
                    <div>
                      <label class="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">N° de referencia / operación (opcional)</label>
                      <input type="text" formControlName="paymentReference" placeholder="Ej. TRX-984512" class="glass-input w-full text-xs px-3 py-2 rounded-xl font-mono" />
                    </div>
                    <div>
                      <label class="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">Comprobante de pago (JPG/PNG/WEBP, máx. 25 MB)</label>
                      <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onReceiptSelected($event)" class="block w-full text-[11px]" />
                      @if (receiptPreviewUrl()) {
                        <div class="mt-2 relative bg-white rounded-xl border border-slate-300 p-1.5">
                          <img [src]="receiptPreviewUrl()" alt="Vista previa comprobante" class="w-full h-36 object-contain rounded-lg" />
                        </div>
                      }
                    </div>
                  </form>
                </div>
              }

              <!-- BLOQUE PASARELA DE TARJETA -->
              @if (selectedMethod() === 'GATEWAY_CARD') {
                <div class="p-4 rounded-2xl glass-subcard space-y-4 text-xs">
                  <!-- Tarjeta visual interactiva -->
                  <div class="rounded-2xl p-4 text-white shadow-lg bg-gradient-to-br from-slate-900 via-sky-900 to-indigo-900 space-y-4 relative overflow-hidden">
                    <div class="flex items-center justify-between">
                      <span class="text-[10px] font-semibold uppercase tracking-widest opacity-80">
                        {{ paymentConfig()?.organizationName || 'Pago seguro' }}
                      </span>
                      <span class="text-xs font-extrabold tracking-wider px-2 py-0.5 rounded bg-white/15">
                        {{ cardBrand() }}
                      </span>
                    </div>
                    <div class="text-base sm:text-lg font-mono font-bold tracking-widest">
                      {{ formattedCardPreview() }}
                    </div>
                    <div class="flex items-end justify-between text-[11px]">
                      <div class="min-w-0">
                        <div class="text-[9px] uppercase opacity-70">Titular</div>
                        <div class="font-semibold uppercase truncate max-w-[160px]">
                          {{ cardForm.value.cardHolderName || 'NOMBRE TITULAR' }}
                        </div>
                      </div>
                      <div class="text-right">
                        <div class="text-[9px] uppercase opacity-70">Vence</div>
                        <div class="font-mono font-semibold">{{ cardForm.value.expiry || 'MM/AA' }}</div>
                      </div>
                    </div>
                  </div>

                  <form [formGroup]="cardForm" class="space-y-3">
                    <div>
                      <label class="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">Número de tarjeta *</label>
                      <input
                        type="text"
                        inputmode="numeric"
                        maxlength="23"
                        formControlName="cardNumber"
                        (input)="onCardNumberInput($event)"
                        placeholder="4532 0150 9821 4412"
                        class="glass-input w-full text-xs px-3 py-2.5 rounded-xl font-mono tracking-wider" />
                      @if (cardDigits().length >= 13 && !isCardLuhnValid()) {
                        <p class="text-[11px] text-rose-600 font-medium mt-1">El número de tarjeta no pasa la verificación.</p>
                      }
                    </div>

                    <div>
                      <label class="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">Nombre del titular *</label>
                      <input
                        type="text"
                        formControlName="cardHolderName"
                        placeholder="Como aparece en la tarjeta"
                        class="glass-input w-full text-xs px-3 py-2.5 rounded-xl uppercase" />
                    </div>

                    <div class="grid grid-cols-2 gap-3">
                      <div>
                        <label class="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">Vencimiento (MM/AA) *</label>
                        <input
                          type="text"
                          inputmode="numeric"
                          maxlength="5"
                          formControlName="expiry"
                          (input)="onExpiryInput($event)"
                          placeholder="08/29"
                          class="glass-input w-full text-xs px-3 py-2.5 rounded-xl font-mono" />
                      </div>
                      <div>
                        <label class="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1">CVV *</label>
                        <input
                          type="password"
                          inputmode="numeric"
                          maxlength="4"
                          formControlName="cvv"
                          placeholder="123"
                          class="glass-input w-full text-xs px-3 py-2.5 rounded-xl font-mono" />
                      </div>
                    </div>

                    <p class="text-[10px] text-slate-500 dark:text-slate-400">
                      Solo almacenamos los últimos 4 dígitos, marca y código de autorización. Nunca se guarda el número completo ni el CVV.
                    </p>
                  </form>
                </div>
              }

              <!-- BLOQUE EFECTIVO CONTRA ENTREGA -->
              @if (selectedMethod() === 'CASH_ON_DELIVERY') {
                <div class="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                  <p class="font-bold text-slate-900 dark:text-white">Pagarás al recibir tu pedido</p>
                  <p class="text-[11px]">No necesitas subir comprobante. Tu pedido quedará registrado con estado <strong>Pendiente contra entrega</strong>.</p>
                </div>
              }

              <button
                type="button"
                (click)="confirmOrder()"
                [disabled]="submitting() || orderService.cart().length === 0"
                class="w-full py-3.5 px-4 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold text-xs shadow-md transition-colors disabled:opacity-40 flex items-center justify-center gap-2">
                @if (submitting()) {
                  <span class="inline-block animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent"></span>
                  Procesando pedido y pago...
                } @else {
                  @if (selectedMethod() === 'GATEWAY_CARD') {
                    Pagar {{ formatCurrency(orderService.cartTotal(), orderService.cartCurrency()) }} y Confirmar
                  } @else if (selectedMethod() === 'CASH_ON_DELIVERY') {
                    Confirmar Pedido (Pago contra entrega)
                  } @else {
                    Confirmar Pedido y Enviar Pago
                  }
                }
              </button>
            </div>
          </div>
        </div>
      }
    </div>

    <!-- Lightbox Zoom QR -->
    @if (qrZoomOpen() && paymentConfig()?.qrUrl) {
      <div class="fixed inset-0 z-[90] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4" (click)="qrZoomOpen.set(false)">
        <div class="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl" (click)="$event.stopPropagation()">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-900">QR oficial de {{ paymentConfig()?.organizationName }}</h3>
            <button type="button" (click)="qrZoomOpen.set(false)" class="text-slate-500 hover:text-slate-900 font-bold">✕</button>
          </div>
          <div class="aspect-square w-full bg-white rounded-2xl border border-slate-200 p-2">
            <img [src]="resolveMediaUrl(paymentConfig()!.qrUrl!)" alt="QR ampliado" class="w-full h-full object-contain" />
          </div>
          <a [href]="resolveMediaUrl(paymentConfig()!.qrUrl!)" download="qr-pago-tienda" class="block w-full py-2.5 rounded-xl bg-sky-700 text-white text-center text-xs font-bold hover:bg-sky-800">
            Descargar imagen QR
          </a>
        </div>
      </div>
    }
  `,
})
export class ClientCartComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  protected readonly orderService = inject(ClientOrderService);
  protected readonly formatCurrency = formatItemCurrency;
  protected readonly resolveMediaUrl = resolveMediaUrl;

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly paymentConfig = signal<StorePaymentConfig | null>(null);
  protected readonly selectedMethod = signal<string>('CASH_ON_DELIVERY');
  protected readonly receiptFile = signal<File | null>(null);
  protected readonly receiptPreviewUrl = signal<string | null>(null);
  protected readonly qrZoomOpen = signal(false);
  protected readonly cardDigits = signal('');

  protected readonly onlinePaymentsEnabled = computed(() => {
    const cfg = this.paymentConfig();
    if (!cfg) return false;
    if (cfg.onlinePaymentsEnabled !== undefined) return cfg.onlinePaymentsEnabled;
    return !!cfg.qrUrl && !!cfg.cardAccount;
  });

  protected readonly availableMethods = computed<string[]>(() => {
    const cfg = this.paymentConfig();
    if (!cfg) return ['CASH_ON_DELIVERY'];
    if (cfg.availablePaymentMethods?.length) return cfg.availablePaymentMethods;
    return this.onlinePaymentsEnabled()
      ? (cfg.enabledMethods?.length ? cfg.enabledMethods : ['QR_BANK', 'GATEWAY_CARD', 'CASH_ON_DELIVERY'])
      : ['CASH_ON_DELIVERY'];
  });

  protected readonly cardBrand = computed(() => detectBrand(this.cardDigits()));
  protected readonly isCardLuhnValid = computed(() => {
    const d = this.cardDigits();
    return d.length >= 13 && d.length <= 19 && passesLuhn(d);
  });
  protected readonly formattedCardPreview = computed(() => {
    const d = this.cardDigits();
    if (!d) return '•••• •••• •••• ••••';
    const padded = d.padEnd(16, '•');
    return padded.replace(/(.{4})/g, '$1 ').trim();
  });

  protected readonly todayStr = (() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  })();

  protected readonly checkoutForm = this.fb.group({
    deliveryAddress: [''],
    notes: [''],
    paymentReference: [''],
  });

  protected readonly cardForm = this.fb.group({
    cardNumber: [''],
    cardHolderName: [''],
    expiry: [''],
    cvv: [''],
  });

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (user?.address) {
      this.checkoutForm.patchValue({ deliveryAddress: user.address });
    }
    const slug = this.orderService.cartStoreSlug();
    if (slug || this.orderService.cart().length > 0) {
      this.orderService.getStorePaymentConfig(slug).subscribe({
        next: cfg => {
          this.paymentConfig.set(cfg);
          const methods = cfg?.availablePaymentMethods?.length
            ? cfg.availablePaymentMethods
            : (cfg?.onlinePaymentsEnabled ? (cfg.enabledMethods || ['QR_BANK', 'CASH_ON_DELIVERY']) : ['CASH_ON_DELIVERY']);
          this.selectedMethod.set(methods[0]);
        },
        error: () => {
          this.selectedMethod.set('CASH_ON_DELIVERY');
        },
      });
    }
  }

  protected methodLabel(method: string): string {
    switch (method) {
      case 'QR_BANK': return 'QR Bancario';
      case 'BANK_TRANSFER': return 'Transferencia bancaria';
      case 'GATEWAY_CARD': return 'Tarjeta de débito / crédito';
      case 'CASH_ON_DELIVERY': return 'Efectivo contra entrega';
      default: return method;
    }
  }

  protected methodHint(method: string): string {
    switch (method) {
      case 'QR_BANK': return 'Escanea el QR abierto de la tienda y sube tu comprobante';
      case 'BANK_TRANSFER': return 'Depósito a cuenta bancaria con comprobante';
      case 'GATEWAY_CARD': return 'Aprobación instantánea con Visa, Mastercard o Amex';
      case 'CASH_ON_DELIVERY': return 'Pagas al momento de recibir tu pedido';
      default: return '';
    }
  }

  protected onCardNumberInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const raw = input.value.replace(/\D/g, '').slice(0, 19);
    const formatted = raw.replace(/(.{4})/g, '$1 ').trim();
    this.cardDigits.set(raw);
    input.value = formatted;
    this.cardForm.patchValue({ cardNumber: formatted }, { emitEvent: false });
  }

  protected onExpiryInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let raw = input.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 3) {
      raw = `${raw.slice(0, 2)}/${raw.slice(2)}`;
    }
    input.value = raw;
    this.cardForm.patchValue({ expiry: raw }, { emitEvent: false });
  }

  protected onReceiptSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.errorMessage.set('Formato de comprobante no válido. Usa JPG, PNG o WEBP.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      this.errorMessage.set('El comprobante excede el límite de 25 MB.');
      return;
    }
    this.errorMessage.set(null);
    this.receiptFile.set(file);
    this.receiptPreviewUrl.set(URL.createObjectURL(file));
  }

  protected onDateChange(itemId: number, event: Event): void {
    this.orderService.updateRequiredDate(itemId, (event.target as HTMLInputElement).value);
  }

  protected increment(item: CartItem): void {
    this.orderService.updateQuantity(item.itemId, item.quantity + 1);
  }

  protected decrement(item: CartItem): void {
    if (item.quantity > 1) {
      this.orderService.updateQuantity(item.itemId, item.quantity - 1);
    } else {
      this.orderService.removeItem(item.itemId);
    }
  }

  protected removeItem(itemId: number): void {
    this.orderService.removeItem(itemId);
  }

  private validateCardInputs(): { cardNumber: string; cardHolderName: string; expiryMonth: number; expiryYear: number; cvv: string } | null {
    const digits = this.cardDigits();
    if (!digits || digits.length < 13 || digits.length > 19 || !passesLuhn(digits)) {
      this.errorMessage.set('Ingresa un número de tarjeta válido.');
      return null;
    }
    const holder = (this.cardForm.value.cardHolderName || '').trim();
    if (holder.length < 2) {
      this.errorMessage.set('Ingresa el nombre del titular de la tarjeta.');
      return null;
    }
    const exp = (this.cardForm.value.expiry || '').trim();
    const match = /^(\d{2})\/(\d{2})$/.exec(exp);
    if (!match) {
      this.errorMessage.set('Ingresa el vencimiento en formato MM/AA.');
      return null;
    }
    const month = parseInt(match[1], 10);
    const year = 2000 + parseInt(match[2], 10);
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    if (month < 1 || month > 12 || year < currentYear || (year === currentYear && month < currentMonth)) {
      this.errorMessage.set('La tarjeta está vencida o el mes/año no es válido.');
      return null;
    }
    const cvv = (this.cardForm.value.cvv || '').trim();
    if (!/^\d{3,4}$/.test(cvv)) {
      this.errorMessage.set('El código CVV debe tener 3 o 4 dígitos.');
      return null;
    }
    return { cardNumber: digits, cardHolderName: holder, expiryMonth: month, expiryYear: year, cvv };
  }

  protected confirmOrder(): void {
    const cartItems = this.orderService.cart();
    if (cartItems.length === 0) return;

    if (cartItems.some(i => !i.requiredDate || i.requiredDate < this.todayStr)) {
      this.errorMessage.set('La fecha requerida de cada producto debe ser igual o posterior a hoy.');
      return;
    }

    const method = this.selectedMethod();
    let cardPayload: { cardNumber: string; cardHolderName: string; expiryMonth: number; expiryYear: number; cvv: string } | null = null;
    if (method === 'GATEWAY_CARD') {
      cardPayload = this.validateCardInputs();
      if (!cardPayload) return;
    }

    const formVal = this.checkoutForm.value;
    const combinedNotes = [
      formVal.deliveryAddress?.trim() ? `Entrega: ${formVal.deliveryAddress.trim()}` : null,
      formVal.notes?.trim() || null,
    ].filter(Boolean).join(' | ') || undefined;

    const reference = formVal.paymentReference?.trim() || undefined;
    const receipt = this.receiptFile();

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.orderService.createOrder({
      items: cartItems.map(i => ({ itemId: i.itemId, quantity: i.quantity, requiredDate: i.requiredDate })),
      notes: combinedNotes,
      paymentMethod: method,
      businessSlug: this.orderService.cartStoreSlug() || undefined,
    }).subscribe({
      next: order => {
        if (method === 'GATEWAY_CARD' && cardPayload) {
          this.orderService.processCardPayment(order.id, {
            ...cardPayload,
            notes: combinedNotes,
          }).subscribe({
            next: () => {
              this.submitting.set(false);
              this.router.navigate(['/cliente/pedidos', order.id], { queryParams: { invoicePrompt: '1' } });
            },
            error: err => {
              this.submitting.set(false);
              this.errorMessage.set(
                err?.error?.error?.message || 'El pedido se creó, pero el pago con tarjeta falló. Puedes reintentar en el detalle del pedido.'
              );
              this.router.navigate(['/cliente/pedidos', order.id]);
            },
          });
        } else if ((method === 'QR_BANK' || method === 'BANK_TRANSFER') && (receipt || reference)) {
          this.orderService.submitOrderPayment(order.id, {
            paymentMethod: method,
            reference,
            notes: combinedNotes,
            receiptFile: receipt,
          }).subscribe({
            next: () => {
              this.submitting.set(false);
              this.router.navigate(['/cliente/pedidos', order.id]);
            },
            error: () => {
              this.submitting.set(false);
              this.router.navigate(['/cliente/pedidos', order.id]);
            },
          });
        } else {
          this.submitting.set(false);
          this.router.navigate(['/cliente/pedidos', order.id]);
        }
      },
      error: (err: any) => {
        this.submitting.set(false);
        this.errorMessage.set(err?.error?.error?.message || err?.error?.message || 'Error al confirmar el pedido.');
      },
    });
  }
}
