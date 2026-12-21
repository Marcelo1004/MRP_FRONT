import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CustomerOrderService } from '../../../core/services/customer-order.service';
import { ReportExportService } from '../../../core/services/report-export.service';
import { resolveMediaUrl } from '../../../core/utils/media.utils';
import {
  CustomerOrderDetailDTO,
  CustomerOrderStatus,
  CustomerOrderSummaryDTO,
} from '../../../models/customer-order.models';
import { PageResponse } from '../../../models/api.models';
import { ToastService } from '../../../shared/toast/toast.service';
import { ErrorModalService } from '../../../shared/error-modal/error-modal.service';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-customer-orders-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePipe, DecimalPipe],
  templateUrl: './customer-orders-list.component.html',
})
export class CustomerOrdersListComponent implements OnInit {
  readonly resolveMediaUrl = resolveMediaUrl;
  private readonly orderService = inject(CustomerOrderService);
  private readonly reportExport = inject(ReportExportService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly errorModal = inject(ErrorModalService);
  protected readonly auth = inject(AuthService);

  protected readonly page = signal<PageResponse<CustomerOrderSummaryDTO> | null>(null);
  protected readonly loading = signal<boolean>(true);
  protected readonly error = signal<string | null>(null);

  protected readonly search = signal<string>('');
  protected readonly statusFilter = signal<CustomerOrderStatus | ''>('');
  protected readonly currentPage = signal<number>(0);
  protected readonly pageSize = signal<number>(20);

  // Detail Modal
  protected readonly isDetailModalOpen = signal<boolean>(false);
  protected readonly loadingDetail = signal<boolean>(false);
  protected readonly selectedOrderDetail = signal<CustomerOrderDetailDTO | null>(null);

  // Payment review & dispute resolution
  protected readonly reviewingPayment = signal(false);
  protected readonly paymentReviewNote = signal('');
  protected readonly confirmingDelivery = signal(false);
  protected readonly resolvingDispute = signal(false);
  protected readonly disputeResolutionNote = signal('');

  // Status Change Modal
  protected readonly isStatusModalOpen = signal<boolean>(false);
  protected readonly orderForStatusChange = signal<CustomerOrderSummaryDTO | CustomerOrderDetailDTO | null>(null);
  protected readonly isSavingStatus = signal<boolean>(false);

  protected readonly statusForm: FormGroup = this.fb.group({
    status: ['', [Validators.required]],
    note: ['', [Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(pageIndex = 0): void {
    this.loading.set(true);
    this.error.set(null);
    this.currentPage.set(pageIndex);

    this.orderService
      .getAll(pageIndex, this.pageSize(), this.statusFilter(), this.search())
      .subscribe({
        next: res => {
          this.page.set(res);
          this.loading.set(false);
        },
        error: err => {
          this.loading.set(false);
          const msg = err.error?.error?.message || err.message || 'Error al cargar los pedidos de clientes';
          this.error.set(msg);
        },
      });
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.search.set(input.value);
    this.loadOrders(0);
  }

  onFilterStatus(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.statusFilter.set(select.value as CustomerOrderStatus | '');
    this.loadOrders(0);
  }

  openDetail(orderId: number): void {
    this.isDetailModalOpen.set(true);
    this.loadingDetail.set(true);
    this.selectedOrderDetail.set(null);

    this.orderService.getById(orderId).subscribe({
      next: detail => {
        this.selectedOrderDetail.set(detail);
        this.loadingDetail.set(false);
      },
      error: err => {
        this.loadingDetail.set(false);
        this.isDetailModalOpen.set(false);
        const msg = err.error?.error?.message || 'No se pudo obtener el detalle del pedido';
        this.errorModal.show('Error al consultar pedido', msg);
      },
    });
  }

  closeDetailModal(): void {
    this.isDetailModalOpen.set(false);
    this.selectedOrderDetail.set(null);
  }

  openStatusModal(order: CustomerOrderSummaryDTO | CustomerOrderDetailDTO): void {
    this.orderForStatusChange.set(order);
    const valid = this.getAvailableTransitions(order.status);
    this.statusForm.reset({
      status: valid.length > 0 ? valid[0].value : '',
      note: '',
    });
    this.isStatusModalOpen.set(true);
  }

  closeStatusModal(): void {
    this.isStatusModalOpen.set(false);
    this.orderForStatusChange.set(null);
    this.statusForm.reset();
  }

  submitStatusChange(): void {
    const order = this.orderForStatusChange();
    if (!order || this.statusForm.invalid) return;

    this.isSavingStatus.set(true);
    const { status, note } = this.statusForm.value;

    this.orderService.updateStatus(order.id, { status, note }).subscribe({
      next: updated => {
        this.isSavingStatus.set(false);
        this.closeStatusModal();
        this.toast.success(`Estado del pedido ${order.orderCode} actualizado a ${this.statusLabel(updated.status)}`);

        // If detail modal is also open, update its content
        if (this.isDetailModalOpen() && this.selectedOrderDetail()?.id === order.id) {
          this.selectedOrderDetail.set(updated);
        }

        this.loadOrders(this.currentPage());
      },
      error: err => {
        this.isSavingStatus.set(false);
        const msg = err.error?.error?.message || 'Error al actualizar el estado del pedido';
        this.errorModal.show('Error en cambio de estado', msg);
      },
    });
  }

  getAvailableTransitions(status: CustomerOrderStatus): { value: CustomerOrderStatus; label: string }[] {
    switch (status) {
      case 'REQUESTED':
        return [
          { value: 'ACCEPTED', label: 'Aceptar Pedido (ACCEPTED)' },
          { value: 'PLANNED', label: 'Marcar Planificado (PLANNED)' },
          { value: 'IN_PRODUCTION', label: 'Iniciar Producción (IN_PRODUCTION)' },
          { value: 'READY', label: 'Marcar Listo (READY)' },
          { value: 'CANCELLED', label: 'Cancelar Pedido (CANCELLED)' },
        ];
      case 'ACCEPTED':
        return [
          { value: 'PLANNED', label: 'Marcar Planificado (PLANNED)' },
          { value: 'IN_PRODUCTION', label: 'Iniciar Producción (IN_PRODUCTION)' },
          { value: 'READY', label: 'Marcar Listo (READY)' },
          { value: 'IN_DELIVERY', label: 'En Entrega / Retiro (IN_DELIVERY)' },
          { value: 'CANCELLED', label: 'Cancelar Pedido (CANCELLED)' },
        ];
      case 'PLANNED':
        return [
          { value: 'IN_PRODUCTION', label: 'Iniciar Producción (IN_PRODUCTION)' },
          { value: 'READY', label: 'Marcar Listo (READY)' },
          { value: 'IN_DELIVERY', label: 'En Entrega / Retiro (IN_DELIVERY)' },
          { value: 'CANCELLED', label: 'Cancelar Pedido (CANCELLED)' },
        ];
      case 'IN_PRODUCTION':
        return [
          { value: 'READY', label: 'Marcar Listo (READY)' },
          { value: 'IN_DELIVERY', label: 'En Entrega / Retiro (IN_DELIVERY)' },
        ];
      case 'READY':
        return [
          { value: 'IN_DELIVERY', label: 'En Entrega / Retiro (IN_DELIVERY)' },
          { value: 'DELIVERED', label: 'Marcar Entregado (DELIVERED)' },
        ];
      case 'IN_DELIVERY':
        return [
          { value: 'DELIVERED', label: 'Marcar Entregado (DELIVERED)' },
          { value: 'DISPUTED', label: 'Abrir Incidencia (DISPUTED)' },
        ];
      case 'DELIVERED':
        return [
          { value: 'DISPUTED', label: 'Abrir Incidencia (DISPUTED)' },
        ];
      case 'COMPLETED':
        return [
          { value: 'DISPUTED', label: 'Abrir Incidencia (DISPUTED)' },
        ];
      case 'DISPUTED':
      case 'EXCHANGE_REQUESTED':
        return [
          { value: 'EXCHANGED', label: 'Aprobar Cambio (EXCHANGED)' },
          { value: 'REFUNDED', label: 'Revertir Venta / Reembolso (REFUNDED)' },
        ];
      default:
        return [];
    }
  }

  hasTransitions(status: CustomerOrderStatus): boolean {
    return this.getAvailableTransitions(status).length > 0;
  }

  canConfirmStoreDelivery(order: CustomerOrderDetailDTO): boolean {
    return !order.storeDeliveryConfirmed &&
      (order.status === 'READY' || order.status === 'IN_DELIVERY' || order.status === 'DELIVERED');
  }

  canResolveDispute(order: CustomerOrderDetailDTO): boolean {
    return order.status === 'DISPUTED' || order.status === 'EXCHANGE_REQUESTED';
  }

  confirmStoreDelivery(orderId: number): void {
    this.confirmingDelivery.set(true);
    this.orderService.confirmDelivery(orderId).subscribe({
      next: updated => {
        this.confirmingDelivery.set(false);
        this.selectedOrderDetail.set(updated);
        this.toast.success(
          updated.status === 'COMPLETED'
            ? 'Doble confirmación completada. Venta finalizada.'
            : 'Entrega confirmada por la tienda. Esperando confirmación del cliente.'
        );
        this.loadOrders(this.currentPage());
      },
      error: err => {
        this.confirmingDelivery.set(false);
        this.errorModal.show('Error al confirmar entrega', err?.error?.error?.message || 'No se pudo confirmar la entrega.');
      },
    });
  }

  resolveDispute(orderId: number, resolutionType: 'EXCHANGE' | 'REFUND'): void {
    this.resolvingDispute.set(true);
    this.orderService.resolveDispute(orderId, resolutionType, this.disputeResolutionNote().trim() || undefined).subscribe({
      next: updated => {
        this.resolvingDispute.set(false);
        this.disputeResolutionNote.set('');
        this.selectedOrderDetail.set(updated);
        this.toast.success(
          resolutionType === 'REFUND'
            ? 'Venta revertida y reembolso registrado.'
            : 'Cambio de producto aprobado y registrado.'
        );
        this.loadOrders(this.currentPage());
      },
      error: err => {
        this.resolvingDispute.set(false);
        this.errorModal.show('Error al resolver incidencia', err?.error?.error?.message || 'No se pudo resolver la incidencia.');
      },
    });
  }

  downloadInvoice(order: CustomerOrderDetailDTO): void {
    this.orderService.downloadInvoicePdf(order.id).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${order.latestInvoice?.invoiceNumber || 'factura-' + order.orderCode}.pdf`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: () => {
        this.errorModal.show('Error al descargar factura', 'No se pudo generar el PDF de la factura.');
      },
    });
  }

  exportOrders(format: 'pdf' | 'xlsx'): void {
    this.reportExport.download('/reports/customer-orders/export', format, 'pedidos_clientes');
  }

  reviewPayment(orderId: number, decision: 'APPROVE' | 'REJECT'): void {
    this.reviewingPayment.set(true);
    this.orderService.reviewPayment(orderId, decision, this.paymentReviewNote().trim() || undefined).subscribe({
      next: updated => {
        this.reviewingPayment.set(false);
        this.paymentReviewNote.set('');
        this.selectedOrderDetail.set(updated);
        this.toast.success(
          decision === 'APPROVE'
            ? `Pago aprobado. Estado del pedido: ${this.statusLabel(updated.status)}.`
            : 'Pago marcado como rechazado.'
        );
        this.loadOrders(this.currentPage());
      },
      error: err => {
        this.reviewingPayment.set(false);
        this.errorModal.show('Error al revisar pago', err?.error?.error?.message || 'No se pudo actualizar el estado del pago.');
      }
    });
  }

  paymentStatusLabel(status?: string | null): string {
    switch (status) {
      case 'PAID': return 'Pagado';
      case 'PAYMENT_SUBMITTED': return 'Comprobante enviado';
      case 'PENDING_ON_DELIVERY': return 'Contra entrega';
      case 'REFUNDED': return 'Reembolsado';
      case 'REJECTED': return 'Rechazado';
      default: return 'Pendiente de pago';
    }
  }

  paymentBadgeClass(status?: string | null): string {
    switch (status) {
      case 'PAID': return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800';
      case 'PAYMENT_SUBMITTED': return 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800';
      case 'PENDING_ON_DELIVERY': return 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600';
      case 'REFUNDED': return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800';
      case 'REJECTED': return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800';
      default: return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800';
    }
  }

  statusLabel(status: CustomerOrderStatus): string {
    switch (status) {
      case 'REQUESTED': return 'Solicitado';
      case 'ACCEPTED': return 'Aceptado';
      case 'PLANNED': return 'Planificado';
      case 'IN_PRODUCTION': return 'En Producción';
      case 'READY': return 'Listo';
      case 'IN_DELIVERY': return 'En Entrega';
      case 'COMPLETED': return 'Completado';
      case 'DELIVERED': return 'Entregado';
      case 'DISPUTED': return 'Incidencia';
      case 'EXCHANGE_REQUESTED': return 'Cambio solicitado';
      case 'EXCHANGED': return 'Cambiado';
      case 'REFUNDED': return 'Reembolsado';
      case 'CANCELLED': return 'Cancelado';
      default: return status;
    }
  }

  statusBadgeClass(status: CustomerOrderStatus): string {
    return `order-status-badge order-status-${status}`;
  }
}
