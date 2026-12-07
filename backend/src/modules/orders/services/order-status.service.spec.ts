import { ConflictException, NotFoundException } from '@nestjs/common';
import {
  OrderStatus,
  PaymentStatus,
} from '../../../generated/prisma/client.js';
import { OrderStatusService } from './order-status.service.js';

const ORDER_ID = 'order-1';

function setup(
  status: OrderStatus,
  paymentStatus: PaymentStatus = PaymentStatus.SUCCEEDED,
) {
  const tx = { tag: 'tx' };
  const prisma = {
    $transaction: vi.fn((fn: (tx: unknown) => unknown) => fn(tx)),
  };
  const orders = {
    lockStatus: vi
      .fn()
      .mockResolvedValue({ id: ORDER_ID, userId: 'u1', status }),
    updateStatusIf: vi.fn().mockResolvedValue(true),
    addHistory: vi.fn().mockResolvedValue(undefined),
    findById: vi
      .fn()
      .mockResolvedValue({ id: ORDER_ID, payment: { status: paymentStatus } }),
    findItems: vi.fn().mockResolvedValue([
      { productId: 'p1', quantity: 2 },
      { productId: 'p2', quantity: 1 },
    ]),
    updatePayment: vi.fn().mockResolvedValue(undefined),
  };
  // stock after the increment: p1 had 3 left, p2 was sold out
  const products = {
    incrementStock: vi.fn(async (_tx: unknown, id: string, qty: number) =>
      id === 'p2' ? qty : 3 + qty,
    ),
  };
  const cache = { invalidateProducts: vi.fn().mockResolvedValue(undefined) };
  const service = new OrderStatusService(
    prisma as never,
    orders as never,
    products as never,
    cache as never,
  );
  return { service, orders, products, cache, tx };
}

describe('OrderStatusService', () => {
  it('cancelling a paid order returns stock, refunds payment and invalidates cached products', async () => {
    const ctx = setup(OrderStatus.PROCESSING);
    await ctx.service.change({
      orderId: ORDER_ID,
      to: OrderStatus.CANCELLED,
      actor: 'admin',
      changedById: 'admin-1',
    });

    expect(ctx.products.incrementStock).toHaveBeenCalledWith(ctx.tx, 'p1', 2);
    expect(ctx.products.incrementStock).toHaveBeenCalledWith(ctx.tx, 'p2', 1);
    expect(ctx.orders.updatePayment).toHaveBeenCalledWith(ctx.tx, ORDER_ID, {
      status: PaymentStatus.REFUNDED,
    });
    // p2 was sold out and is back in stock, so list pages are invalidated too
    expect(ctx.cache.invalidateProducts).toHaveBeenCalledWith(['p1', 'p2'], {
      lists: true,
    });
  });

  it('restock that does not bring a sold-out product back keeps list pages cached', async () => {
    const ctx = setup(OrderStatus.PROCESSING);
    ctx.products.incrementStock.mockImplementation(
      async (_tx: unknown, _id: string, qty: number) => 10 + qty,
    );
    await ctx.service.change({
      orderId: ORDER_ID,
      to: OrderStatus.CANCELLED,
      actor: 'admin',
      changedById: 'admin-1',
    });
    expect(ctx.cache.invalidateProducts).toHaveBeenCalledWith(['p1', 'p2'], {
      lists: false,
    });
  });

  it('records history with actor and reason', async () => {
    const ctx = setup(OrderStatus.PROCESSING);
    await ctx.service.change({
      orderId: ORDER_ID,
      to: OrderStatus.SHIPPED,
      actor: 'admin',
      changedById: 'admin-1',
      reason: 'TTN 123',
    });

    expect(ctx.orders.addHistory).toHaveBeenCalledWith(ctx.tx, {
      orderId: ORDER_ID,
      fromStatus: OrderStatus.PROCESSING,
      toStatus: OrderStatus.SHIPPED,
      changedById: 'admin-1',
      reason: 'TTN 123',
    });
    expect(ctx.products.incrementStock).not.toHaveBeenCalled();
    expect(ctx.cache.invalidateProducts).not.toHaveBeenCalled();
  });

  it('fails with 409 when the status changed concurrently (compare-and-set lost)', async () => {
    const ctx = setup(OrderStatus.NEW);
    ctx.orders.updateStatusIf.mockResolvedValue(false);

    await expect(
      ctx.service.change({
        orderId: ORDER_ID,
        to: OrderStatus.CANCELLED,
        actor: 'customer',
        changedById: 'u1',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(ctx.products.incrementStock).not.toHaveBeenCalled();
  });

  it('returns 404 for a missing order', async () => {
    const ctx = setup(OrderStatus.NEW);
    ctx.orders.lockStatus.mockResolvedValue(null);

    await expect(
      ctx.service.change({
        orderId: ORDER_ID,
        to: OrderStatus.CANCELLED,
        actor: 'admin',
        changedById: 'a',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
