import { inject, Injectable, signal, computed } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { ApiResponse, PageResponse } from '../../models/api.models';
import { StorePaymentConfig } from '../../models/public.models';
import { environment } from '../../../environments/environment';

export interface CartItem {
  itemId: number;
  code: string;
  name: string;
  quantity: number;
  salePrice: number;
  saleCurrency: string;
  requiredDate: string;
  organizationCode?: string;
  imageUrl?: string | null;
  availabilityStatus?: 'IN_STOCK' | 'LOW_STOCK' | 'BACKORDER' | 'OUT_OF_STOCK';
  allowBackorder?: boolean;
}

export interface CustomerOrderSummary {
  id: number;
  orderCode: string;
  orderNumber?: string;
  status: string;
  paymentStatus?: string;
  paymentMethod?: string | null;
  totalAmount?: number;
  currency?: string;
  itemsCount: number;
  totalItems?: number;
  totalQuantity: number;
  organizationId?: number;
  organizationCode?: string;
  organizationName?: string;
  earliestRequiredDate?: string | null;
  createdAt: string;
}

export interface CustomerOrderItemDetail {
  id: number;
  itemId: number;
  code: string;
  itemCode?: string;
  name: string;
  itemName?: string;
  uom: string;
  itemUom?: string;
  quantity: number;
  unitPrice?: number;
  subtotal?: number;
  requiredDate: string;
  imageUrl?: string | null;
}

export interface CustomerOrderStatusHistory {
  id: number;
  fromStatus: string | null;
  toStatus: string;
  changedAt: string;
  changedByUsername: string | null;
  note: string | null;
}

export interface CustomerOrderDetail {
  id: number;
  orderCode: string;
  orderNumber?: string;
  status: string;
  paymentStatus?: string;
  paymentMethod?: string | null;
  totalAmount?: number;
  currency?: string;
  paymentReference?: string | null;
  paymentReceiptUrl?: string | null;
  cardLast4?: string | null;
  cardBrand?: string | null;
  paymentAuthorizationCode?: string | null;
  paymentNotes?: string | null;
  paidAt?: string | null;
  organizationId?: number;
  organizationCode?: string;
  organizationName?: string;
  organizationAddress?: string | null;
  organizationLatitude?: number | null;
  organizationLongitude?: number | null;
  organizationMapsUrl?: string | null;
  storeDeliveryConfirmed?: boolean;
  storeDeliveryConfirmedAt?: string | null;
  storeDeliveryConfirmedByUsername?: string | null;
  clientDeliveryConfirmed?: boolean;
  clientDeliveryConfirmedAt?: string | null;
  disputeReason?: string | null;
  resolutionType?: string | null;
  resolutionNotes?: string | null;
  latestInvoice?: {
    id: number;
    invoiceNumber: string;
    recipientEmail: string;
    totalAmount: number;
    currency: string;
    status: string;
    emailSent: boolean;
    message?: string | null;
    sentAt?: string | null;
    createdAt?: string | null;
  } | null;
  notes: string | null;
  createdAt: string;
  items: CustomerOrderItemDetail[];
  statusHistory: CustomerOrderStatusHistory[];
  history?: CustomerOrderStatusHistory[];
}

const BASE_URL = `${environment.apiUrl}/client/orders`;
const CART_STORAGE_KEY = 'mrp_client_cart';
const PENDING_STORAGE_KEY = 'mrp_pending_order_item';

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

@Injectable({ providedIn: 'root' })
export class ClientOrderService {
  private readonly http = inject(HttpClient);

  private readonly _cart = signal<CartItem[]>(this.loadCartFromStorage());
  readonly cart = this._cart.asReadonly();
  readonly cartCount = computed(() => this._cart().reduce((sum, item) => sum + item.quantity, 0));
  readonly cartTotal = computed(() => this._cart().reduce((sum, item) => sum + (Number(item.salePrice || 0) * item.quantity), 0));
  readonly cartCurrency = computed(() => this._cart()[0]?.saleCurrency || 'BOB');
  readonly cartStoreSlug = computed(() => this._cart().find(i => !!i.organizationCode)?.organizationCode || null);

  constructor() {
    this.restorePendingItem();
  }

  addItem(item: {
    itemId: number;
    code: string;
    name: string;
    quantity?: number;
    salePrice?: number | null;
    saleCurrency?: string;
    requiredDate?: string;
    organizationCode?: string;
    imageUrl?: string | null;
    availabilityStatus?: 'IN_STOCK' | 'LOW_STOCK' | 'BACKORDER' | 'OUT_OF_STOCK';
    allowBackorder?: boolean;
  }): void {
    const qty = item.quantity && item.quantity > 0 ? item.quantity : 1;
    const reqDate = item.requiredDate && item.requiredDate >= todayIsoDate() ? item.requiredDate : todayIsoDate();
    let current = [...this._cart()];

    // Un pedido pertenece a una sola tienda: si el usuario cambia de negocio, reiniciamos el carrito
    const existingStore = current.find(i => !!i.organizationCode)?.organizationCode;
    if (item.organizationCode && existingStore && existingStore.toLowerCase() !== item.organizationCode.toLowerCase()) {
      current = [];
    }

    const index = current.findIndex(i => i.itemId === item.itemId);

    if (index >= 0) {
      current[index] = {
        ...current[index],
        quantity: current[index].quantity + qty,
        salePrice: item.salePrice != null ? Number(item.salePrice) : current[index].salePrice,
        saleCurrency: item.saleCurrency || current[index].saleCurrency || 'BOB',
        requiredDate: current[index].requiredDate || reqDate,
        imageUrl: item.imageUrl ?? current[index].imageUrl ?? null,
        availabilityStatus: item.availabilityStatus ?? current[index].availabilityStatus,
        allowBackorder: item.allowBackorder ?? current[index].allowBackorder,
      };
    } else {
      current.push({
        itemId: item.itemId,
        code: item.code,
        name: item.name,
        quantity: qty,
        salePrice: Number(item.salePrice || 0),
        saleCurrency: item.saleCurrency || 'BOB',
        requiredDate: reqDate,
        organizationCode: item.organizationCode,
        imageUrl: item.imageUrl ?? null,
        availabilityStatus: item.availabilityStatus,
        allowBackorder: item.allowBackorder,
      });
    }

    this.saveCart(current);
  }

  updateQuantity(itemId: number, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(itemId);
      return;
    }
    const current = this._cart().map(i => i.itemId === itemId ? { ...i, quantity } : i);
    this.saveCart(current);
  }

  updateRequiredDate(itemId: number, requiredDate: string): void {
    const safeDate = requiredDate && requiredDate >= todayIsoDate() ? requiredDate : todayIsoDate();
    const current = this._cart().map(i => i.itemId === itemId ? { ...i, requiredDate: safeDate } : i);
    this.saveCart(current);
  }

  removeItem(itemId: number): void {
    this.saveCart(this._cart().filter(i => i.itemId !== itemId));
  }

  clearCart(): void {
    this.saveCart([]);
  }

  restorePendingItem(): void {
    if (typeof sessionStorage === 'undefined') return;
    const raw = sessionStorage.getItem(PENDING_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.itemId) {
          this.addItem({
            itemId: parsed.itemId,
            code: parsed.itemCode || 'PROD',
            name: parsed.itemName || 'Producto',
            quantity: parsed.quantity || 1,
            salePrice: parsed.salePrice ?? 0,
            saleCurrency: parsed.saleCurrency || 'BOB',
            requiredDate: parsed.requiredDate,
            organizationCode: parsed.organizationCode,
            imageUrl: parsed.imageUrl ?? null,
            availabilityStatus: parsed.availabilityStatus,
            allowBackorder: parsed.allowBackorder,
          });
        }
        sessionStorage.removeItem(PENDING_STORAGE_KEY);
      } catch {
        sessionStorage.removeItem(PENDING_STORAGE_KEY);
      }
    }
  }

  private saveCart(items: CartItem[]): void {
    this._cart.set(items);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    }
  }

  private loadCartFromStorage(): CartItem[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      const parsed: any[] = saved ? JSON.parse(saved) : [];
      const minDate = todayIsoDate();
      return parsed.map(it => ({
        itemId: Number(it.itemId),
        code: String(it.code || ''),
        name: String(it.name || ''),
        quantity: Number(it.quantity || 1),
        salePrice: Number(it.salePrice || 0),
        saleCurrency: String(it.saleCurrency || 'BOB'),
        requiredDate: it.requiredDate && it.requiredDate >= minDate ? String(it.requiredDate) : minDate,
        organizationCode: it.organizationCode,
        imageUrl: it.imageUrl ?? null,
        availabilityStatus: it.availabilityStatus,
        allowBackorder: it.allowBackorder,
      }));
    } catch {
      return [];
    }
  }

  // ── Orders & Payments API ─────────────────────────────────────

  getStorePaymentConfig(businessSlug?: string | null): Observable<StorePaymentConfig> {
    let params = new HttpParams();
    if (businessSlug && businessSlug.trim()) {
      params = params.set('businessSlug', businessSlug.trim());
    }
    return this.http.get<ApiResponse<StorePaymentConfig>>(`${BASE_URL}/store-payment-config`, { params }).pipe(
      map(res => res.data!)
    );
  }

  createOrder(payload: {
    items: { itemId: number; quantity: number; requiredDate: string }[];
    notes?: string;
    paymentMethod?: string;
    businessSlug?: string;
    organizationId?: number;
  }): Observable<CustomerOrderDetail> {
    return this.http.post<ApiResponse<CustomerOrderDetail>>(BASE_URL, payload).pipe(
      map(res => {
        if (!res.success || !res.data) {
          throw new Error(res.error?.message || 'Error al procesar el pedido');
        }
        return res.data;
      }),
      tap(() => this.clearCart())
    );
  }

  submitOrderPayment(
    orderId: number,
    payload: { paymentMethod: string; reference?: string; notes?: string; receiptFile?: File | null }
  ): Observable<CustomerOrderDetail> {
    const formData = new FormData();
    formData.append('paymentMethod', payload.paymentMethod);
    if (payload.reference) formData.append('reference', payload.reference);
    if (payload.notes) formData.append('notes', payload.notes);
    if (payload.receiptFile) formData.append('receipt', payload.receiptFile);

    return this.http.post<ApiResponse<CustomerOrderDetail>>(`${BASE_URL}/${orderId}/payment`, formData).pipe(
      map(res => res.data!)
    );
  }

  processCardPayment(
    orderId: number,
    payload: {
      cardNumber: string;
      cardHolderName: string;
      expiryMonth: number;
      expiryYear: number;
      cvv: string;
      notes?: string;
    }
  ): Observable<CustomerOrderDetail> {
    return this.http.post<ApiResponse<CustomerOrderDetail>>(`${BASE_URL}/${orderId}/payment/card`, payload).pipe(
      map(res => res.data!)
    );
  }

  getMyOrders(status?: string, page = 0, size = 20, businessSlug?: string): Observable<PageResponse<CustomerOrderSummary>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size)
      .set('allStores', 'true')
      .set('_ts', String(Date.now()));
    if (status && status !== 'ALL') {
      params = params.set('status', status);
    }
    if (businessSlug && businessSlug.trim()) {
      params = params.set('businessSlug', businessSlug.trim());
    }
    return this.http.get<ApiResponse<PageResponse<CustomerOrderSummary>>>(BASE_URL, { params }).pipe(
      map(res => res.data!)
    );
  }

  getMyOrderDetail(orderId: number): Observable<CustomerOrderDetail> {
    const params = new HttpParams().set('_ts', String(Date.now()));
    return this.http.get<ApiResponse<CustomerOrderDetail>>(`${BASE_URL}/${orderId}`, { params }).pipe(
      map(res => res.data!)
    );
  }

  confirmReceipt(orderId: number, note?: string): Observable<CustomerOrderDetail> {
    return this.http.patch<ApiResponse<CustomerOrderDetail>>(`${BASE_URL}/${orderId}/confirm-receipt`, { note }).pipe(
      map(res => res.data!)
    );
  }

  reportDispute(
    orderId: number,
    reason: string,
    requestedResolution: 'EXCHANGE' | 'REFUND'
  ): Observable<CustomerOrderDetail> {
    return this.http.post<ApiResponse<CustomerOrderDetail>>(`${BASE_URL}/${orderId}/dispute`, {
      reason,
      requestedResolution,
    }).pipe(map(res => res.data!));
  }

  sendInvoice(
    orderId: number,
    recipientEmail: string,
    confirmEmail?: string
  ): Observable<any> {
    return this.http.post<ApiResponse<any>>(`${BASE_URL}/${orderId}/invoice/send`, {
      recipientEmail,
      confirmEmail,
    }).pipe(map(res => res.data!));
  }

  downloadInvoicePdf(orderId: number): Observable<Blob> {
    return this.http.get(`${BASE_URL}/${orderId}/invoice/pdf`, { responseType: 'blob' });
  }

  cancelMyOrder(orderId: number, reason?: string): Observable<CustomerOrderDetail> {
    return this.http.patch<ApiResponse<CustomerOrderDetail>>(`${BASE_URL}/${orderId}/cancel`, { reason }).pipe(
      map(res => res.data!)
    );
  }
}
