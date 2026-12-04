import {
  OrderStatus,
  PaymentStatus,
  Prisma,
} from '../../../generated/prisma/client.js';
import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto.js';
import { toMoney } from '../../../common/utils/money.util.js';
import type { OrderWithDetails } from '../orders.repository.js';

export class OrderItemResponseDto {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export class OrderPaymentResponseDto {
  status: PaymentStatus;
  amount: number;
  providerRef: string | null;
  failureReason: string | null;
}

export class OrderStatusHistoryDto {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  reason: string | null;
  changedBy: { id: string; email: string } | null;
  createdAt: Date;
}

export class OrderCustomerDto {
  id: string;
  email: string;
  name: string | null;
}

export type OrderView = 'customer' | 'admin';

export class OrderResponseDto {
  id: string;
  status: OrderStatus;
  totalAmount: number;
  shippingAddress: string;
  comment: string | null;
  items: OrderItemResponseDto[];
  payment: OrderPaymentResponseDto | null;
  statusHistory: OrderStatusHistoryDto[];
  customer: OrderCustomerDto;
  createdAt: Date;
  updatedAt: Date;

  static from(
    order: OrderWithDetails,
    view: OrderView = 'customer',
  ): OrderResponseDto {
    return {
      id: order.id,
      status: order.status,
      totalAmount: toMoney(order.totalAmount),
      shippingAddress: order.shippingAddress,
      comment: order.comment,
      items: order.items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        unitPrice: toMoney(item.unitPrice),
        quantity: item.quantity,
        lineTotal: toMoney(
          new Prisma.Decimal(item.unitPrice).mul(item.quantity),
        ),
      })),
      payment: order.payment && {
        status: order.payment.status,
        amount: toMoney(order.payment.amount),
        providerRef: order.payment.providerRef,
        failureReason: order.payment.failureReason,
      },
      statusHistory: order.statusHistory.map((h) => ({
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        reason: h.reason,
        changedBy: view === 'admin' ? h.changedBy : null,
        createdAt: h.createdAt,
      })),
      customer: order.user,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}

export class OrderListResponseDto {
  items: OrderResponseDto[];
  meta: PaginationMetaDto;
}
