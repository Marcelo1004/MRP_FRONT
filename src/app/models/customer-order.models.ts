export type CustomerOrderStatus =
  | 'REQUESTED'
  | 'ACCEPTED'
  | 'PLANNED'
  | 'IN_PRODUCTION'
  | 'READY'
  | 'IN_DELIVERY'
  | 'COMPLETED'
  | 'DELIVERED'
  | 'DISPUTED'
  | 'EXCHANGE_REQUESTED'
  | 'EXCHANGED'
  | 'REFUNDED'
  | 'CANCELLED';

export type PaymentStatus =
  | 'PENDING_PAYMENT'
  | 'PENDING_ON_DELIVERY'
  | 'PAYMENT_SUBMITTED'
  | 'PAID'
  | 'REJECTED'
  | 'REFUNDED';

export interface OrderInvoiceDTO {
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
}

export interface CustomerOrderItemDTO {
  id: number;
  itemId: number;
  itemCode: string;
  itemName: string;
  uom: string;
  imageUrl?: string | null;
  quantity: number;
  unitPrice?: number;
  subtotal?: number;
  requiredDate: string;
  createdAt: string;
}

export interface CustomerOrderStatusHistoryDTO {
  id: number;
  fromStatus?: CustomerOrderStatus | null;
  toStatus: CustomerOrderStatus;
  changedByUserId?: number | null;
  changedByUsername?: string | null;
  note?: string | null;
  changedAt: string;
}

export interface CustomerOrderSummaryDTO {
  id: number;
  uuid?: string;
  orderCode: string;
  clientUserId: number;
  clientUsername: string;
  clientFullName?: string;
  status: CustomerOrderStatus;
  paymentStatus?: PaymentStatus;
  paymentMethod?: string | null;
  totalAmount?: number;
  currency?: string;
  itemsCount: number;
  totalQuantity: number;
  earliestRequiredDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerOrderDetailDTO {
  id: number;
  uuid?: string;
  orderCode: string;
  clientUserId: number;
  clientUsername: string;
  clientFullName?: string;
  clientEmail?: string;
  status: CustomerOrderStatus;
  paymentStatus?: PaymentStatus;
  paymentMethod?: string | null;
  totalAmount?: number;
  currency?: string;
  paymentReference?: string | null;
  paymentReceiptUrl?: string | null;
  paymentNotes?: string | null;
  paidAt?: string | null;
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
  latestInvoice?: OrderInvoiceDTO | null;
  notes?: string | null;
  itemsCount: number;
  totalQuantity: number;
  createdAt: string;
  updatedAt: string;
  items: CustomerOrderItemDTO[];
  history: CustomerOrderStatusHistoryDTO[];
}

export interface UpdateCustomerOrderStatusRequest {
  status: CustomerOrderStatus;
  note?: string | null;
}
