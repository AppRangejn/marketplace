import type { Cart } from '../../types';
import { makeStore } from '../index';
import { cartApi } from './cartApi';

vi.mock('../../config/env', () => ({
  env: { apiUrl: 'http://api.test', supportPhone: '', supportEmail: '' },
}));

const cartWith = (quantity: number): Cart => ({
  items: [
    {
      productId: 'p1',
      name: 'Phone',
      imageUrl: null,
      price: 100,
      quantity,
      stock: 10,
      isAvailable: true,
      lineTotal: 100 * quantity,
    },
  ],
  totalQuantity: quantity,
  totalAmount: 100 * quantity,
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

interface PendingRequest {
  quantity: number;
  respond: (res: Response) => void;
}

function setup() {
  const pending: PendingRequest[] = [];
  const fetchMock = vi.fn(async (input: Request) => {
    if (input.method === 'GET') return json(cartWith(1));
    const { quantity } = (await input.json()) as { quantity: number };
    return new Promise<Response>((respond) =>
      pending.push({ quantity, respond }),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  const store = makeStore();
  const quantity = () =>
    cartApi.endpoints.getCart.select()(store.getState()).data?.items[0]
      ?.quantity;
  return { store, pending, quantity };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('cart mutations', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends quantity changes one by one and keeps the latest value', async () => {
    const { store, pending, quantity } = setup();
    await store.dispatch(cartApi.endpoints.getCart.initiate());

    const first = store.dispatch(
      cartApi.endpoints.updateCartItem.initiate({
        productId: 'p1',
        quantity: 2,
      }),
    );
    const second = store.dispatch(
      cartApi.endpoints.updateCartItem.initiate({
        productId: 'p1',
        quantity: 3,
      }),
    );
    await flush();

    expect(quantity()).toBe(3);
    expect(pending.map((p) => p.quantity)).toEqual([2]);

    pending[0].respond(json(cartWith(2)));
    await first;
    await flush();
    expect(quantity()).toBe(3);
    expect(pending.map((p) => p.quantity)).toEqual([2, 3]);

    pending[1].respond(json(cartWith(3)));
    await second;
    expect(quantity()).toBe(3);
  });

  it('rolls back only the failed latest change', async () => {
    const { store, pending, quantity } = setup();
    await store.dispatch(cartApi.endpoints.getCart.initiate());

    const request = store.dispatch(
      cartApi.endpoints.updateCartItem.initiate({
        productId: 'p1',
        quantity: 5,
      }),
    );
    await flush();
    expect(quantity()).toBe(5);

    pending[0].respond(
      json({ statusCode: 409, message: 'Not enough stock' }, 409),
    );
    await request;
    expect(quantity()).toBe(1);
  });
});
