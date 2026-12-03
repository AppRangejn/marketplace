import { BadRequestException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { InsufficientStockException } from '../exceptions/insufficient-stock.exception.js';
import { CheckoutService } from './checkout.service.js';

const P1 = '11111111-1111-4111-8111-111111111111';
const P2 = '22222222-2222-4222-8222-222222222222';
const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

function createStock(
  initial: Record<string, { stock: number; price: number; name: string }>,
) {
  const stock = structuredClone(initial);
  return {
    stock,
    decrementStock: vi.fn(async (_tx: unknown, id: string, qty: number) => {
      const p = stock[id];
      if (!p || p.stock < qty) return null;
      p.stock -= qty;
      return {
        id,
        name: p.name,
        price: new Prisma.Decimal(p.price),
        stock: p.stock,
      };
    }),
    findAvailability: vi.fn(async (_tx: unknown, ids: string[]) =>
      ids.map((id) => ({
        id,
        name: stock[id]?.name ?? null,
        stock: stock[id]?.stock ?? 0,
        isActive: !!stock[id],
      })),
    ),
  };
}

function setup(cartLines: Array<{ productId: string; quantity: number }>) {
  const products = createStock({
    [P1]: { stock: 5, price: 10.5, name: 'Mouse' },
    [P2]: { stock: 1, price: 100, name: 'Keyboard' },
  });
  const tx = { tag: 'tx' };
  const prisma = {
    $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => {
      const snapshot = structuredClone(products.stock);
      try {
        return await fn(tx);
      } catch (err) {
        Object.assign(products.stock, snapshot);
        throw err;
      }
    }),
  };
  const cart = {
    findItemsForCheckout: vi.fn().mockResolvedValue(cartLines),
    clear: vi.fn().mockResolvedValue(undefined),
  };
  const orders = {
    create: vi.fn(
      async (
        _tx: unknown,
        data: { items: unknown[]; totalAmount: Prisma.Decimal },
      ) => ({
        id: 'order-1',
        userId: USER,
        status: 'NEW',
        totalAmount: data.totalAmount,
        shippingAddress: 'Kyiv',
        comment: null,
        items: data.items,
        payment: {
          status: 'PENDING',
          amount: data.totalAmount,
          providerRef: null,
          failureReason: null,
        },
        statusHistory: [],
        user: { id: USER, email: 'c@example.com', name: null },
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    ),
  };
  const queue = { enqueueProcessing: vi.fn().mockResolvedValue(undefined) };
  const cache = { invalidate: vi.fn().mockResolvedValue(undefined) };

  const service = new CheckoutService(
    prisma as never,
    cart as never,
    products as never,
    orders as never,
    queue as never,
    cache as never,
  );
  return { service, products, prisma, cart, orders, queue, cache, tx };
}

describe('CheckoutService', () => {
  it('reserves stock, creates the order with price snapshots and clears the cart', async () => {
    const ctx = setup([{ productId: P1, quantity: 2 }]);

    const order = await ctx.service.checkout(USER, { shippingAddress: 'Kyiv' });

    expect(ctx.products.stock[P1].stock).toBe(3);
    expect(order.totalAmount).toBe(21);
    expect(order.items).toEqual([
      expect.objectContaining({
        productId: P1,
        productName: 'Mouse',
        unitPrice: 10.5,
        quantity: 2,
      }),
    ]);
    expect(ctx.cart.clear).toHaveBeenCalledWith(USER, ctx.tx);
  });

  it('runs every write inside the same transaction', async () => {
    const ctx = setup([{ productId: P1, quantity: 1 }]);
    await ctx.service.checkout(USER, { shippingAddress: 'Kyiv' });

    expect(ctx.prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(ctx.cart.findItemsForCheckout).toHaveBeenCalledWith(USER, ctx.tx);
    expect(ctx.products.decrementStock).toHaveBeenCalledWith(ctx.tx, P1, 1);
    expect(ctx.orders.create).toHaveBeenCalledWith(ctx.tx, expect.anything());
  });

  it('enqueues processing and invalidates the catalog cache only after commit', async () => {
    const ctx = setup([{ productId: P1, quantity: 1 }]);
    await ctx.service.checkout(USER, { shippingAddress: 'Kyiv' });

    expect(ctx.queue.enqueueProcessing).toHaveBeenCalledWith('order-1');
    expect(ctx.cache.invalidate).toHaveBeenCalled();
    const committedAt = ctx.prisma.$transaction.mock.invocationCallOrder[0];
    expect(
      ctx.queue.enqueueProcessing.mock.invocationCallOrder[0],
    ).toBeGreaterThan(committedAt);
  });

  it('rejects an empty cart', async () => {
    const ctx = setup([]);
    await expect(
      ctx.service.checkout(USER, { shippingAddress: 'Kyiv' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(ctx.orders.create).not.toHaveBeenCalled();
  });

  it('throws 409 with details and rolls back ALL reservations when one line is short', async () => {
    const ctx = setup([
      { productId: P1, quantity: 2 },
      { productId: P2, quantity: 3 },
    ]);

    const error = await ctx.service
      .checkout(USER, { shippingAddress: 'Kyiv' })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(InsufficientStockException);
    expect((error as InsufficientStockException).items).toEqual([
      {
        productId: P2,
        name: 'Keyboard',
        requested: 3,
        available: 1,
        isActive: true,
      },
    ]);
    expect(ctx.products.stock[P1].stock).toBe(5);
    expect(ctx.products.stock[P2].stock).toBe(1);
    expect(ctx.orders.create).not.toHaveBeenCalled();
    expect(ctx.cart.clear).not.toHaveBeenCalled();
    expect(ctx.queue.enqueueProcessing).not.toHaveBeenCalled();
  });

  it('reports unavailable (archived/deleted) products as unavailable', async () => {
    const ctx = setup([
      { productId: '99999999-9999-4999-8999-999999999999', quantity: 1 },
    ]);
    const error = (await ctx.service
      .checkout(USER, { shippingAddress: 'Kyiv' })
      .catch((e: unknown) => e)) as InsufficientStockException;

    expect(error.items[0]).toMatchObject({ available: 0, isActive: false });
  });

  it('locks rows in a stable productId order to avoid deadlocks', async () => {
    const ctx = setup([
      { productId: P2, quantity: 1 },
      { productId: P1, quantity: 1 },
    ]);
    await ctx.service.checkout(USER, { shippingAddress: 'Kyiv' });

    const order = ctx.products.decrementStock.mock.calls.map(([, id]) => id);
    expect(order).toEqual([P1, P2]);
  });

  it('never sells more than available when checkouts compete for the last unit', async () => {
    const a = setup([{ productId: P2, quantity: 1 }]);
    const b = setup([{ productId: P2, quantity: 1 }]);
    b.products.stock[P2] = a.products.stock[P2];

    const results = await Promise.allSettled([
      a.service.checkout(USER, { shippingAddress: 'Kyiv' }),
      b.service.checkout(USER, { shippingAddress: 'Kyiv' }),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(a.products.stock[P2].stock).toBe(0);
  });
});
