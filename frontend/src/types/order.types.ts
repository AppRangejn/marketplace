import type { PaginationQuery } from './api.types';

export type OrderStatus =
  'NEW' | 'PROCESSING' | 'SHIPPED' | 'COMPLETED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED';

export interface OrderItem {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderPayment {
  status: PaymentStatus;
  amount: number;
  providerRef: string | null;
  failureReason: string | null;
}

export interface OrderStatusHistoryEntry {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  reason: string | null;
  changedBy: { id: string; email: string } | null;
  createdAt: string;
}

export interface Order {
  id: string;
  status: OrderStatus;
  totalAmount: number;
  shippingAddress: string;
  comment: string | null;
  items: OrderItem[];
  payment: OrderPayment | null;
  statusHistory: OrderStatusHistoryEntry[];
  customer: { id: string; email: string; name: string | null };
  createdAt: string;
  updatedAt: string;
}

export interface OrderQuery extends PaginationQuery {
  status?: OrderStatus;
}

export interface AdminOrderQuery extends OrderQuery {
  userId?: string;
  customerEmail?: string;
  from?: string;
  to?: string;
}

export interface CheckoutRequest {
  idempotencyKey: string;
  shippingAddress: string;
  comment?: string;
  expectedTotal?: number;
}

export interface UpdateOrderStatusRequest {
  id: string;
  status: OrderStatus;
  reason?: string;
}

export interface StockShortage {
  productId: string;
  name: string | null;
  requested: number;
  available: number;
  isActive: boolean;
}
