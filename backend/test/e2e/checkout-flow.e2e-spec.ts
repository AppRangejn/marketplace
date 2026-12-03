import {
  bearer,
  createAdminToken,
  createTestApp,
  registerCustomer,
  resetState,
  TestContext,
  waitFor,
} from '../utils/test-app.js';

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
    await ctx.app.close();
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
      .send({ stock: 1 })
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
});
