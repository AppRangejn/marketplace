import { Injectable } from '@nestjs/common';
import {
  OrderStatus,
  PaymentStatus,
  Prisma,
} from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/prisma/prisma.service.js';
import type { DbClient } from '../../infrastructure/prisma/prisma.types.js';

const ORDER_DETAILS = {
  items: { orderBy: { productName: 'asc' } },
  payment: true,
  statusHistory: {
    orderBy: { createdAt: 'asc' },
    include: { changedBy: { select: { id: true, email: true } } },
  },
  user: { select: { id: true, email: true, name: true } },
} satisfies Prisma.OrderInclude;

export type OrderWithDetails = Prisma.OrderGetPayload<{
  include: typeof ORDER_DETAILS;
}>;

export interface NewOrderData {
  userId: string;
  totalAmount: Prisma.Decimal;
  shippingAddress: string;
  comment?: string;
  idempotencyKey?: string;
  items: Array<{
    productId: string;
    productName: string;
    unitPrice: Prisma.Decimal;
    quantity: number;
  }>;
}

@Injectable()
export class OrdersRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(db: DbClient, data: NewOrderData): Promise<OrderWithDetails> {
    return db.order.create({
      data: {
        userId: data.userId,
        totalAmount: data.totalAmount,
        shippingAddress: data.shippingAddress,
        comment: data.comment,
        idempotencyKey: data.idempotencyKey,
        status: OrderStatus.NEW,
        items: { create: data.items },
        payment: {
          create: { amount: data.totalAmount, status: PaymentStatus.PENDING },
        },
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: OrderStatus.NEW,
            changedById: data.userId,
          },
        },
      },
      include: ORDER_DETAILS,
    });
  }

  findById(
    id: string,
    db: DbClient = this.prisma,
  ): Promise<OrderWithDetails | null> {
    return db.order.findUnique({ where: { id }, include: ORDER_DETAILS });
  }

  findByIdempotencyKey(
    userId: string,
    idempotencyKey: string,
    db: DbClient = this.prisma,
  ): Promise<OrderWithDetails | null> {
    return db.order.findUnique({
      where: { userId_idempotencyKey: { userId, idempotencyKey } },
      include: ORDER_DETAILS,
    });
  }

  /**
   * Reads the order status and locks the row until the transaction ends, so
   * concurrent status changes (worker payment vs. customer cancel) run in turn
   * instead of one failing with a compare-and-set conflict.
   */
  async lockStatus(
    tx: DbClient,
    id: string,
  ): Promise<{ id: string; userId: string; status: OrderStatus } | null> {
    const [row] = await tx.$queryRaw<
      { id: string; userId: string; status: OrderStatus }[]
    >`SELECT id, user_id AS "userId", status FROM orders WHERE id = ${id}::uuid FOR UPDATE`;
    return row ?? null;
  }

  async findPage(where: Prisma.OrderWhereInput, skip: number, take: number) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        include: ORDER_DETAILS,
      }),
      this.prisma.order.count({ where }),
    ]);
    return { items, total };
  }

  async updateStatusIf(
    db: DbClient,
    id: string,
    from: OrderStatus,
    to: OrderStatus,
  ): Promise<boolean> {
    const { count } = await db.order.updateMany({
      where: { id, status: from },
      data: { status: to },
    });
    return count === 1;
  }

  addHistory(
    db: DbClient,
    data: Prisma.OrderStatusHistoryUncheckedCreateInput,
  ) {
    return db.orderStatusHistory.create({ data });
  }

  findItems(db: DbClient, orderId: string) {
    return db.orderItem.findMany({
      where: { orderId },
      select: { productId: true, quantity: true },
      orderBy: { productId: 'asc' },
    });
  }

  updatePayment(
    db: DbClient,
    orderId: string,
    data: Prisma.PaymentUpdateInput,
  ) {
    return db.payment.update({ where: { orderId }, data });
  }

  async markChargeRefunded(
    orderId: string,
    providerRef: string,
  ): Promise<boolean> {
    const { count } = await this.prisma.payment.updateMany({
      where: {
        orderId,
        status: { not: PaymentStatus.SUCCEEDED },
        order: { status: OrderStatus.CANCELLED },
      },
      data: {
        status: PaymentStatus.REFUNDED,
        providerRef,
        failureReason: null,
      },
    });
    return count === 1;
  }

  findStaleNewOrderIds(olderThan: Date) {
    return this.prisma.order
      .findMany({
        where: { status: OrderStatus.NEW, createdAt: { lt: olderThan } },
        select: { id: true },
      })
      .then((rows) => rows.map((r) => r.id));
  }
}
