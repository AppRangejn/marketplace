import {
  bearer,
  createAdminToken,
  createTestApp,
  registerCustomer,
  resetState,
  TestContext,
  waitFor,
} from '../utils/test-app.js';
import { RedisThrottlerStorage } from '../../src/infrastructure/redis/redis-throttler.storage.js';

interface ProductBody {
  id: string;
  stock: number;
  price: number;
}
interface OrderBody {
  id: string;
  status: string;
  totalAmount: number;
  payment: { status: string };
  items: Array<{ productId: string; quantity: number; unitPrice: number }>;
}

describe('Checkout flow (e2e)', () => {
  let ctx: TestContext;
  let adminToken: string;
  let categoryId: string;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  afterAll(async () => {
    await ctx.close();
  });

  beforeEach(async () => {
    await resetState(ctx);
    adminToken = await createAdminToken(ctx);
    const category = await ctx
      .http()
      .post('/api/admin/categories')
      .set(bearer(adminToken))
      .send({ name: 'Accessories' })
      .expect(201);
    categoryId = (category.body as { id: string }).id;
  });

  async function createProduct(
    stock: number,
    price = 25.5,
  ): Promise<ProductBody> {
    const res = await ctx
      .http()
      .post('/api/admin/products')
      .set(bearer(adminToken))
      .send({
        name: `Product ${Math.random()}`,
        description: 'Test',
        price,
        stock,
        categoryId,
      })
      .expect(201);
    return res.body as ProductBody;
  }

  const getStock = async (productId: string) =>
    (
      (await ctx.http().get(`/api/products/${productId}`).expect(200))
        .body as ProductBody
    ).stock;

  const addToCart = (token: string, productId: string, quantity: number) =>
    ctx
      .http()
      .post('/api/cart/items')
      .set(bearer(token))
      .send({ productId, quantity });

  const checkout = (token: string) =>
    ctx
      .http()
      .post('/api/orders')
      .set(bearer(token))
      .send({ shippingAddress: 'Kyiv, Test St. 1' });

  it('cart → checkout → stock decreases → order is paid by the queue worker', async () => {
    const product = await createProduct(10, 25.5);
    const customer = await registerCustomer(ctx);

    const cart = await addToCart(customer, product.id, 3).expect(201);
    expect(cart.body).toMatchObject({ totalQuantity: 3, totalAmount: 76.5 });

    const res = await checkout(customer).expect(201);
    const order = res.body as OrderBody;
    expect(order).toMatchObject({ status: 'NEW', totalAmount: 76.5 });
    expect(order.items).toEqual([
      expect.objectContaining({
        productId: product.id,
        quantity: 3,
        unitPrice: 25.5,
      }),
    ]);

    expect(await getStock(product.id)).toBe(7);

    const emptyCart = await ctx
      .http()
      .get('/api/cart')
      .set(bearer(customer))
      .expect(200);
    expect(emptyCart.body).toMatchObject({ items: [], totalQuantity: 0 });

    const processed = await waitFor(
      async () =>
        (
          await ctx
            .http()
            .get(`/api/orders/${order.id}`)
            .set(bearer(customer))
            .expect(200)
        ).body as OrderBody,
      (o) => o.status !== 'NEW',
    );
    expect(processed).toMatchObject({
      status: 'PROCESSING',
      payment: { status: 'SUCCEEDED' },
    });

    const history = await ctx
      .http()
      .get('/api/orders')
      .set(bearer(customer))
      .expect(200);
    expect(history.body).toMatchObject({ meta: { total: 1 } });
  });

  it('rejects checkout when stock dropped below the cart quantity, without side effects', async () => {
    const product = await createProduct(2);
    const customer = await registerCustomer(ctx);
    await addToCart(customer, product.id, 2).expect(201);

    await ctx
      .http()
      .patch(`/api/admin/products/${product.id}`)
      .set(bearer(adminToken))
      .send({ stock: 1, expectedStock: 2 })
      .expect(200);

    const res = await checkout(customer).expect(409);
    expect(res.body).toMatchObject({
      statusCode: 409,
      details: {
        items: [{ productId: product.id, requested: 2, available: 1 }],
      },
    });

    expect(await getStock(product.id)).toBe(1);
    expect(await ctx.prisma.order.count()).toBe(0);
    const cart = await ctx
      .http()
      .get('/api/cart')
      .set(bearer(customer))
      .expect(200);
    expect(cart.body).toMatchObject({
      totalQuantity: 2,
      items: [{ isAvailable: false }],
    });
  });

  it('never oversells under concurrent checkouts (race condition)', async () => {
    const STOCK = 3;
    const BUYERS = 10;
    const product = await createProduct(STOCK);

    const customers = await Promise.all(
      Array.from({ length: BUYERS }, () => registerCustomer(ctx)),
    );
    for (const token of customers)
      await addToCart(token, product.id, 1).expect(201);

    const responses = await Promise.all(
      customers.map((token) => checkout(token)),
    );
    const statuses = responses.map((r) => r.status);

    expect(statuses.filter((s) => s === 201)).toHaveLength(STOCK);
    expect(statuses.filter((s) => s === 409)).toHaveLength(BUYERS - STOCK);
    expect(await getStock(product.id)).toBe(0);
    expect(await ctx.prisma.order.count()).toBe(STOCK);
  });

  it('sells the last unit to exactly one of two simultaneous buyers', async () => {
    const product = await createProduct(1);
    const [first, second] = await Promise.all([
      registerCustomer(ctx),
      registerCustomer(ctx),
    ]);
    await addToCart(first, product.id, 1).expect(201);
    await addToCart(second, product.id, 1).expect(201);

    const responses = await Promise.all([checkout(first), checkout(second)]);
    const statuses = responses.map((r) => r.status).sort();

    expect(statuses).toEqual([201, 409]);
    const loser = responses.find((r) => r.status === 409)!;
    expect(loser.body).toMatchObject({
      details: {
        items: [{ productId: product.id, requested: 1, available: 0 }],
      },
    });

    const stored = await ctx.prisma.product.findUniqueOrThrow({
      where: { id: product.id },
    });
    expect(stored.stock).toBe(0);
    expect(await ctx.prisma.order.count()).toBe(1);
    expect(await ctx.prisma.orderItem.count()).toBe(1);
  });

  it('customer cancellation returns stock; other users cannot touch the order', async () => {
    const product = await createProduct(5);
    const owner = await registerCustomer(ctx);
    const stranger = await registerCustomer(ctx);
    await addToCart(owner, product.id, 2).expect(201);
    const order = (await checkout(owner).expect(201)).body as OrderBody;
    expect(await getStock(product.id)).toBe(3);

    await ctx
      .http()
      .get(`/api/orders/${order.id}`)
      .set(bearer(stranger))
      .expect(403);
    await ctx
      .http()
      .post(`/api/orders/${order.id}/cancel`)
      .set(bearer(stranger))
      .send({})
      .expect(403);
    await ctx
      .http()
      .get('/api/orders/00000000-0000-4000-8000-000000000000')
      .set(bearer(owner))
      .expect(404);

    const cancelled = await ctx
      .http()
      .post(`/api/orders/${order.id}/cancel`)
      .set(bearer(owner))
      .send({ reason: 'Changed my mind' })
      .expect(200);
    expect(cancelled.body).toMatchObject({ status: 'CANCELLED' });
    expect(await getStock(product.id)).toBe(5);

    await ctx
      .http()
      .post(`/api/orders/${order.id}/cancel`)
      .set(bearer(owner))
      .send({})
      .expect(409);
  });

  it('simultaneous cancellations return the stock exactly once', async () => {
    const product = await createProduct(5);
    const customer = await registerCustomer(ctx);
    await addToCart(customer, product.id, 2).expect(201);
    const order = (await checkout(customer).expect(201)).body as OrderBody;

    const [byCustomer, byAdmin] = await Promise.all([
      ctx
        .http()
        .post(`/api/orders/${order.id}/cancel`)
        .set(bearer(customer))
        .send({}),
      ctx
        .http()
        .patch(`/api/admin/orders/${order.id}/status`)
        .set(bearer(adminToken))
        .send({ status: 'CANCELLED' }),
    ]);

    expect([byCustomer.status, byAdmin.status].sort()).toEqual([200, 409]);
    const loser = byCustomer.status === 409 ? byCustomer : byAdmin;
    expect((loser.body as { message: string }).message).toMatch(
      /Cannot change order status/,
    );
    expect(await getStock(product.id)).toBe(5);
  });

  it('admin moves the order through fulfilment; invalid transitions are rejected', async () => {
    const product = await createProduct(5);
    const customer = await registerCustomer(ctx);
    await addToCart(customer, product.id, 1).expect(201);
    const order = (await checkout(customer).expect(201)).body as OrderBody;
    await waitFor(
      async () =>
        (await ctx.prisma.order.findUniqueOrThrow({ where: { id: order.id } }))
          .status,
      (s) => s === 'PROCESSING',
    );

    const setStatus = (status: string) =>
      ctx
        .http()
        .patch(`/api/admin/orders/${order.id}/status`)
        .set(bearer(adminToken))
        .send({ status });

    await setStatus('COMPLETED').expect(409);
    await setStatus('SHIPPED').expect(200);
    await setStatus('CANCELLED').expect(409);
    const done = await setStatus('COMPLETED').expect(200);
    expect(done.body).toMatchObject({ status: 'COMPLETED' });

    await ctx.http().get('/api/admin/orders').set(bearer(customer)).expect(403);

    const summary = await ctx
      .http()
      .get('/api/admin/analytics/summary')
      .set(bearer(adminToken))
      .expect(200);
    expect(summary.body).toMatchObject({
      ordersCount: 1,
      revenue: 25.5,
      itemsSold: 1,
    });
  });

  it('invalidates the cached catalog when a product changes', async () => {
    const product = await createProduct(5, 10);
    const list = () => ctx.http().get('/api/products').expect(200);

    expect((await list()).body).toMatchObject({ items: [{ price: 10 }] });
    await ctx
      .http()
      .patch(`/api/admin/products/${product.id}`)
      .set(bearer(adminToken))
      .send({ price: 12.99 })
      .expect(200);
    expect((await list()).body).toMatchObject({ items: [{ price: 12.99 }] });

    await ctx
      .http()
      .delete(`/api/admin/products/${product.id}`)
      .set(bearer(adminToken))
      .expect(204);
    expect((await list()).body).toMatchObject({
      items: [],
      meta: { total: 0 },
    });
    await ctx.http().get(`/api/products/${product.id}`).expect(404);
  });

  it('admin stock edit does not overwrite a purchase made while editing', async () => {
    const product = await createProduct(10);
    const customer = await registerCustomer(ctx);
    await addToCart(customer, product.id, 3).expect(201);
    await checkout(customer).expect(201);

    await ctx
      .http()
      .patch(`/api/admin/products/${product.id}`)
      .set(bearer(adminToken))
      .send({ stock: 15 })
      .expect(400);
    expect(await getStock(product.id)).toBe(7);
    for (const body of [
      { stock: null, expectedStock: 7 },
      { name: null },
      { description: null },
      { price: null },
      { categoryId: null },
      { isActive: null },
    ]) {
      await ctx
        .http()
        .patch(`/api/admin/products/${product.id}`)
        .set(bearer(adminToken))
        .send(body)
        .expect(400);
    }
    await ctx
      .http()
      .patch(`/api/admin/products/${product.id}`)
      .set(bearer(adminToken))
      .send({ imageUrl: null })
      .expect(200);
    expect(await getStock(product.id)).toBe(7);

    const stale = await ctx
      .http()
      .patch(`/api/admin/products/${product.id}`)
      .set(bearer(adminToken))
      .send({ stock: 15, expectedStock: 10 })
      .expect(409);
    expect(stale.body).toMatchObject({
      details: { field: 'stock', expectedStock: 10, currentStock: 7 },
    });
    expect(await getStock(product.id)).toBe(7);

    await ctx
      .http()
      .patch(`/api/admin/products/${product.id}`)
      .set(bearer(adminToken))
      .send({ stock: 15, expectedStock: 7 })
      .expect(200);
    expect(await getStock(product.id)).toBe(15);
  });

  it('parallel add-to-cart requests cannot exceed the stock', async () => {
    const product = await createProduct(3);
    const customer = await registerCustomer(ctx);

    const results = await Promise.all(
      Array.from({ length: 6 }, () => addToCart(customer, product.id, 1)),
    );
    const statuses = results.map((r) => r.status).sort();
    expect(statuses.filter((s) => s === 201)).toHaveLength(3);
    expect(statuses.filter((s) => s === 409)).toHaveLength(3);

    const cart = await ctx
      .http()
      .get('/api/cart')
      .set(bearer(customer))
      .expect(200);
    expect(cart.body).toMatchObject({ totalQuantity: 3 });
  });

  it('adding more of a cart item during checkout is never lost', async () => {
    const product = await createProduct(100);
    for (let round = 0; round < 5; round++) {
      const customer = await registerCustomer(ctx);
      await addToCart(customer, product.id, 1).expect(201);

      const [order, added] = await Promise.all([
        checkout(customer),
        addToCart(customer, product.id, 2),
      ]);
      expect(order.status).toBe(201);
      expect(added.status).toBe(201);

      const ordered = (order.body as OrderBody).items[0].quantity;
      const cart = await ctx
        .http()
        .get('/api/cart')
        .set(bearer(customer))
        .expect(200);
      // either the order took 3 and the cart is empty, or it took 1 and 2 stay in the cart
      expect(
        ordered + (cart.body as { totalQuantity: number }).totalQuantity,
      ).toBe(3);
    }
  });

  it('a sold-out product leaves the cached in-stock list right after the purchase', async () => {
    const product = await createProduct(1);
    const inStock = async () =>
      (
        (
          await ctx
            .http()
            .get('/api/products')
            .query({ inStock: true })
            .expect(200)
        ).body as { items: { id: string }[] }
      ).items.map((p) => p.id);
    expect(await inStock()).toContain(product.id);

    const customer = await registerCustomer(ctx);
    await addToCart(customer, product.id, 1).expect(201);
    const order = (await checkout(customer).expect(201)).body as OrderBody;
    expect(await inStock()).not.toContain(product.id);

    await ctx
      .http()
      .patch(`/api/admin/orders/${order.id}/status`)
      .set(bearer(adminToken))
      .send({ status: 'CANCELLED', reason: 'test' })
      .expect(200);
    expect(await inStock()).toContain(product.id);
  });

  it('deletes a category with archived products unless they were ordered', async () => {
    const unsold = await createProduct(5);
    await ctx
      .http()
      .delete(`/api/admin/products/${unsold.id}`)
      .set(bearer(adminToken))
      .expect(204);
    await ctx
      .http()
      .delete(`/api/admin/categories/${categoryId}`)
      .set(bearer(adminToken))
      .expect(204);

    const category = await ctx
      .http()
      .post('/api/admin/categories')
      .set(bearer(adminToken))
      .send({ name: 'Cables' })
      .expect(201);
    categoryId = (category.body as { id: string }).id;
    const sold = await createProduct(5);
    const customer = await registerCustomer(ctx);
    await addToCart(customer, sold.id, 1).expect(201);
    await checkout(customer).expect(201);
    await ctx
      .http()
      .delete(`/api/admin/products/${sold.id}`)
      .set(bearer(adminToken))
      .expect(204);

    const res = await ctx
      .http()
      .delete(`/api/admin/categories/${categoryId}`)
      .set(bearer(adminToken))
      .expect(409);
    expect(res.body).toMatchObject({ details: { archivedWithOrders: 1 } });
  });

  it('rejects null for required category fields, allows clearing the description', async () => {
    await ctx
      .http()
      .post('/api/admin/categories')
      .set(bearer(adminToken))
      .send({ name: 'Cables', slug: null })
      .expect(400);
    for (const body of [{ name: null }, { slug: null }]) {
      await ctx
        .http()
        .patch(`/api/admin/categories/${categoryId}`)
        .set(bearer(adminToken))
        .send(body)
        .expect(400);
    }
    const cleared = await ctx
      .http()
      .patch(`/api/admin/categories/${categoryId}`)
      .set(bearer(adminToken))
      .send({ description: null })
      .expect(200);
    expect(cleared.body).toMatchObject({
      name: 'Accessories',
      description: null,
    });
  });

  it('hides staff emails from customers but shows them to admins', async () => {
    const product = await createProduct(5);
    const customer = await registerCustomer(ctx);
    await addToCart(customer, product.id, 1).expect(201);
    const order = (await checkout(customer).expect(201)).body as OrderBody;
    await ctx
      .http()
      .post(`/api/orders/${order.id}/cancel`)
      .set(bearer(customer))
      .send({})
      .expect(200);

    const mine = await ctx
      .http()
      .get(`/api/orders/${order.id}`)
      .set(bearer(customer))
      .expect(200);
    const history = (mine.body as { statusHistory: { changedBy: unknown }[] })
      .statusHistory;
    expect(history.every((h) => h.changedBy === null)).toBe(true);

    const admin = await ctx
      .http()
      .get(`/api/admin/orders/${order.id}`)
      .set(bearer(adminToken))
      .expect(200);
    const adminHistory = (
      admin.body as { statusHistory: { changedBy: { email: string } | null }[] }
    ).statusHistory;
    expect(adminHistory.some((h) => h.changedBy?.email)).toBe(true);
  });

  it('treats % and _ in search as plain characters', async () => {
    await createProduct(1);
    const res = await ctx.http().get('/api/products?search=%25').expect(200);
    expect((res.body as { meta: { total: number } }).meta.total).toBe(0);
  });

  it('a retried checkout with the same Idempotency-Key creates one order', async () => {
    const product = await createProduct(10);
    const customer = await registerCustomer(ctx);
    await addToCart(customer, product.id, 2).expect(201);

    const send = () =>
      ctx
        .http()
        .post('/api/orders')
        .set(bearer(customer))
        .set('Idempotency-Key', 'checkout-attempt-1')
        .send({ shippingAddress: 'Kyiv, Test St. 1' });
    const [a, b] = await Promise.all([send(), send()]);

    expect([a.status, b.status]).toEqual([201, 201]);
    expect((a.body as OrderBody).id).toBe((b.body as OrderBody).id);
    expect(await getStock(product.id)).toBe(8);
    const orders = await ctx
      .http()
      .get('/api/orders')
      .set(bearer(customer))
      .expect(200);
    expect((orders.body as { meta: { total: number } }).meta.total).toBe(1);
  });

  it('two parallel checkouts of one cart without Idempotency-Key create one order', async () => {
    const product = await createProduct(10);
    const customer = await registerCustomer(ctx);
    await addToCart(customer, product.id, 2).expect(201);

    const responses = await Promise.all([
      checkout(customer),
      checkout(customer),
    ]);
    const statuses = responses.map((r) => r.status).sort();

    expect(statuses).toEqual([201, 400]);
    expect(await getStock(product.id)).toBe(8);
    expect(await ctx.prisma.order.count()).toBe(1);
  });

  it('rejects a malformed Idempotency-Key', async () => {
    const customer = await registerCustomer(ctx);
    await ctx
      .http()
      .post('/api/orders')
      .set(bearer(customer))
      .set('Idempotency-Key', 'bad key!')
      .send({ shippingAddress: 'Kyiv, Test St. 1' })
      .expect(400);
  });

  it('keeps rate limit counters in Redis and blocks after the limit', async () => {
    const storage = new RedisThrottlerStorage(ctx.redis);
    const hit = () => storage.increment('ip-1', 60_000, 2, 60_000, 'auth');
    await hit();
    const second = await hit();
    const third = await hit();

    expect(second.isBlocked).toBe(false);
    expect(third).toMatchObject({ isBlocked: true, totalHits: 3 });
    expect(third.timeToBlockExpire).toBeGreaterThan(0);
    expect(await ctx.redis.exists('throttle:auth:ip-1:blocked')).toBe(1);
  });

  it('finds products by words in the description and by word prefixes', async () => {
    await ctx
      .http()
      .post('/api/admin/products')
      .set(bearer(adminToken))
      .send({
        name: 'Навушники Aura',
        description: 'Бездротові навушники з активним шумозаглушенням',
        price: 1999,
        stock: 3,
        categoryId,
      })
      .expect(201);
    await createProduct(3);

    const search = async (q: string) =>
      (
        (
          await ctx
            .http()
            .get(`/api/products?search=${encodeURIComponent(q)}`)
            .expect(200)
        ).body as { meta: { total: number } }
      ).meta.total;

    expect(await search('шумозаглушенням')).toBe(1);
    expect(await search('бездрот')).toBe(1);
    expect(await search('aura')).toBe(1);
    expect(await search('ura')).toBe(1);
    expect(await search('телевізор')).toBe(0);
  });

  it('archived products do not appear in full-text search results', async () => {
    const send = (name: string) =>
      ctx
        .http()
        .post('/api/admin/products')
        .set(bearer(adminToken))
        .send({
          name,
          description: 'Колонка з глибоким басом',
          price: 500,
          stock: 3,
          categoryId,
        })
        .expect(201);
    const archived = (await send('Колонка Old')).body as ProductBody;
    await send('Колонка New');
    await ctx
      .http()
      .delete(`/api/admin/products/${archived.id}`)
      .set(bearer(adminToken))
      .expect(204);

    const res = await ctx.http().get('/api/products?search=басом').expect(200);
    expect((res.body as { meta: { total: number } }).meta.total).toBe(1);
    const admin = await ctx
      .http()
      .get('/api/admin/products?search=басом&status=archived')
      .set(bearer(adminToken))
      .expect(200);
    expect((admin.body as { meta: { total: number } }).meta.total).toBe(1);
  });

  it('returns only requested products for the ids filter', async () => {
    const a = await createProduct(1);
    await createProduct(1);
    const res = await ctx.http().get(`/api/products?ids=${a.id}`).expect(200);
    expect(
      (res.body as { items: { id: string }[] }).items.map((p) => p.id),
    ).toEqual([a.id]);
  });

  it('merges a guest cart into the account cart within stock limits', async () => {
    const plenty = await createProduct(10);
    const scarce = await createProduct(2);
    const archived = await createProduct(5);
    await ctx
      .http()
      .delete(`/api/admin/products/${archived.id}`)
      .set(bearer(adminToken))
      .expect((r) => expect([200, 204]).toContain(r.status));
    const token = await registerCustomer(ctx);
    await addToCart(token, plenty.id, 4).expect(201);

    const res = await ctx
      .http()
      .post('/api/cart/merge')
      .set(bearer(token))
      .send({
        items: [
          { productId: plenty.id, quantity: 3 },
          { productId: scarce.id, quantity: 5 },
          { productId: archived.id, quantity: 1 },
        ],
      })
      .expect(200);
    const body = res.body as {
      cart: { items: { productId: string; quantity: number }[] };
      adjustments: { productId: string; reason: string; quantity: number }[];
    };
    const qty = Object.fromEntries(
      body.cart.items.map((i) => [i.productId, i.quantity]),
    );
    expect(qty).toEqual({ [plenty.id]: 4, [scarce.id]: 2 });
    expect(body.adjustments).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          productId: scarce.id,
          reason: 'limited',
          quantity: 2,
        }),
        expect.objectContaining({
          productId: archived.id,
          reason: 'unavailable',
        }),
      ]),
    );
  });

  it('manages saved addresses with a single default per account', async () => {
    const token = await registerCustomer(ctx);
    const other = await registerCustomer(ctx);
    const create = (t: string, body: Record<string, unknown>) =>
      ctx
        .http()
        .post('/api/users/me/addresses')
        .set(bearer(t))
        .send({
          recipientName: 'Іван Петренко',
          phone: '+380 67 123 45 67',
          city: 'Київ',
          addressLine: 'вул. Хрещатик, 1',
          ...body,
        });

    const first = (await create(token, {}).expect(201)).body as {
      id: string;
      isDefault: boolean;
    };
    expect(first.isDefault).toBe(true);
    const second = (await create(token, { isDefault: true }).expect(201))
      .body as { id: string };
    await create(token, { phone: 'abc' }).expect(400);
    await create(token, { isDefault: null }).expect(400);
    for (const body of [
      { recipientName: null },
      { phone: null },
      { city: null },
      { addressLine: null },
      { isDefault: null },
    ]) {
      await ctx
        .http()
        .patch(`/api/users/me/addresses/${first.id}`)
        .set(bearer(token))
        .send(body)
        .expect(400);
    }

    const list = async (t: string) =>
      (
        await ctx
          .http()
          .get('/api/users/me/addresses')
          .set(bearer(t))
          .expect(200)
      ).body as { id: string; isDefault: boolean }[];
    expect(
      (await list(token)).filter((a) => a.isDefault).map((a) => a.id),
    ).toEqual([second.id]);

    const relabeled = await ctx
      .http()
      .patch(`/api/users/me/addresses/${first.id}`)
      .set(bearer(token))
      .send({ label: 'Робота' })
      .expect(200);
    expect((relabeled.body as { label: string | null }).label).toBe('Робота');
    const cleared = await ctx
      .http()
      .patch(`/api/users/me/addresses/${first.id}`)
      .set(bearer(token))
      .send({ label: '' })
      .expect(200);
    expect((cleared.body as { label: string | null }).label).toBeNull();

    await ctx
      .http()
      .patch(`/api/users/me/addresses/${first.id}`)
      .set(bearer(other))
      .send({ city: 'Львів' })
      .expect(404);
    await ctx
      .http()
      .delete(`/api/users/me/addresses/${second.id}`)
      .set(bearer(token))
      .expect(204);
    expect(await list(token)).toEqual([
      expect.objectContaining({ id: first.id, isDefault: true }),
    ]);
    expect(await list(other)).toEqual([]);
  });

  it('uploads a product image and serves it with safe headers', async () => {
    const product = await createProduct(1);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const res = await ctx
      .http()
      .post(`/api/admin/products/${product.id}/image`)
      .set(bearer(adminToken))
      .attach('image', png, { filename: 'a.png', contentType: 'image/png' })
      .expect(201);
    const url = (res.body as { imageUrl: string }).imageUrl;
    expect(url).toMatch(/^\/uploads\/[\w-]+\.png$/);

    const file = await ctx.http().get(url).expect(200);
    expect(file.headers['content-type']).toBe('image/png');
    expect(file.headers['cache-control']).toContain('immutable');
    expect(file.headers['content-security-policy']).toContain('sandbox');
    await ctx.http().get('/uploads/missing.png').expect(404);
    await ctx.http().get('/uploads/..%2Fpackage.json').expect(404);
  });

  it('rejects analytics and order date filters that are not plain days', async () => {
    for (const bad of ['2026-12', '2026', '2026-W49-4', '20261204']) {
      await ctx
        .http()
        .get(`/api/admin/analytics/summary?from=${bad}`)
        .set(bearer(adminToken))
        .expect(400);
      await ctx
        .http()
        .get(`/api/admin/orders?to=${bad}`)
        .set(bearer(adminToken))
        .expect(400);
    }
    await ctx
      .http()
      .get('/api/admin/analytics/summary?from=2026-11-01&to=2026-11-30')
      .set(bearer(adminToken))
      .expect(200);
  });
});
