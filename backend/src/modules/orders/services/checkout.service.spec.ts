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
    lockForCheckout: vi.fn().mockResolvedValue(undefined),
    findItemsForCheckout: vi
      .fn()
      .mockResolvedValue(
        cartLines.map((l, i) => ({ id: `item-${i + 1}`, ...l })),
      ),
    removeItems: vi.fn().mockResolvedValue(undefined),
  };
  const orders = {
    findByIdempotencyKey: vi.fn().mockResolvedValue(null),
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
  const outbox = { add: vi.fn().mockResolvedValue(undefined) };
  const cache = { invalidateProducts: vi.fn().mockResolvedValue(undefined) };

  const service = new CheckoutService(
    prisma as never,
    cart as never,
    products as never,
    orders as never,
    outbox as never,
    cache as never,
  );
  return { service, products, prisma, cart, orders, outbox, cache, tx };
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
    expect(ctx.cart.removeItems).toHaveBeenCalledWith(['item-1'], ctx.tx);
  });

  it('locks the cart before reading it, so parallel checkouts of one cart are serialized', async () => {
    const ctx = setup([{ productId: P1, quantity: 1 }]);
    await ctx.service.checkout(USER, { shippingAddress: 'Kyiv' });

    expect(ctx.cart.lockForCheckout).toHaveBeenCalledWith(USER, ctx.tx);
    expect(ctx.cart.lockForCheckout.mock.invocationCallOrder[0]).toBeLessThan(
      ctx.cart.findItemsForCheckout.mock.invocationCallOrder[0],
    );
  });

  it('runs every write inside the same transaction', async () => {
    const ctx = setup([{ productId: P1, quantity: 1 }]);
    await ctx.service.checkout(USER, { shippingAddress: 'Kyiv' });

    expect(ctx.prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(ctx.cart.findItemsForCheckout).toHaveBeenCalledWith(USER, ctx.tx);
    expect(ctx.products.decrementStock).toHaveBeenCalledWith(ctx.tx, P1, 1);
    expect(ctx.orders.create).toHaveBeenCalledWith(ctx.tx, expect.anything());
  });

  it('writes the order.created outbox event in the same transaction as the order', async () => {
    const ctx = setup([{ productId: P1, quantity: 1 }]);
    await ctx.service.checkout(USER, { shippingAddress: 'Kyiv' });

    expect(ctx.outbox.add).toHaveBeenCalledWith(ctx.tx, 'order.created', {
      orderId: 'order-1',
    });
    expect(ctx.cache.invalidateProducts).toHaveBeenCalledWith([P1], {
      lists: false,
    });
  });

  it('buying the last unit invalidates catalog lists too (product sold out)', async () => {
    const ctx = setup([{ productId: P2, quantity: 1 }]);
    await ctx.service.checkout(USER, { shippingAddress: 'Kyiv' });

    expect(ctx.cache.invalidateProducts).toHaveBeenCalledWith([P2], {
      lists: true,
    });
  });

  it('returns the existing order for a repeated idempotency key without touching stock', async () => {
    const ctx = setup([{ productId: P1, quantity: 1 }]);
    const first = await ctx.service.checkout(
      USER,
      { shippingAddress: 'Kyiv' },
      'key-12345678',
    );
    ctx.orders.findByIdempotencyKey.mockResolvedValue(
      ctx.orders.create.mock.results[0].value,
    );

    const retry = await ctx.service.checkout(
      USER,
      { shippingAddress: 'Kyiv' },
      'key-12345678',
    );
    expect(retry.id).toBe(first.id);
    expect(ctx.orders.create).toHaveBeenCalledTimes(1);
    expect(ctx.products.stock[P1].stock).toBe(4);
  });

  it('returns the winner order when a parallel request with the same key hits the unique index', async () => {
    const ctx = setup([{ productId: P1, quantity: 1 }]);
    const winner = await ctx.orders.create(ctx.tx, {
      items: [],
      totalAmount: new Prisma.Decimal(10.5),
    });
    ctx.orders.create.mockClear();
    ctx.orders.create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('unique', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );
    ctx.orders.findByIdempotencyKey
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(winner);

    const result = await ctx.service.checkout(
      USER,
      { shippingAddress: 'Kyiv' },
      'key-12345678',
    );
    expect(result.id).toBe('order-1');
    expect(ctx.products.stock[P1].stock).toBe(5);
  });

  it('rejects the order and restores stock when prices changed since the cart was shown', async () => {
    const ctx = setup([{ productId: P1, quantity: 2 }]);

    await expect(
      ctx.service.checkout(USER, {
        shippingAddress: 'Kyiv',
        expectedTotal: 20,
      }),
    ).rejects.toMatchObject({
      response: {
        details: {
          reason: 'price_changed',
          expectedTotal: 20,
          actualTotal: 21,
        },
      },
    });
    expect(ctx.products.stock[P1].stock).toBe(5);
    expect(ctx.orders.create).not.toHaveBeenCalled();
  });

  it('accepts the order when the expected total matches', async () => {
    const ctx = setup([{ productId: P1, quantity: 2 }]);
    await expect(
      ctx.service.checkout(USER, {
        shippingAddress: 'Kyiv',
        expectedTotal: 21,
      }),
    ).resolves.toMatchObject({ totalAmount: 21 });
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
    expect(ctx.cart.removeItems).not.toHaveBeenCalled();
    expect(ctx.outbox.add).not.toHaveBeenCalled();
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
