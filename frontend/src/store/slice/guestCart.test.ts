import { cartApi } from '../api/cartApi';
import { makeStore } from '../index';
import { credentialsReceived } from './auth.slice';
import guestCartSlice, {
  GUEST_CART_STORAGE_KEY,
  guestItemAdded,
  parseGuestCart,
} from './guestCart.slice';

vi.mock('../../config/env', () => ({
  env: { apiUrl: 'http://api.test', supportPhone: '', supportEmail: '' },
}));

const P1 = '11111111-1111-4111-8111-111111111111';
const P2 = '22222222-2222-4222-8222-222222222222';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

const login = (role: 'CUSTOMER' | 'ADMIN' = 'CUSTOMER') =>
  credentialsReceived({
    accessToken: 'token',
    user: { id: 'u1', email: 'c@test.ua', name: null, role },
  } as never);

describe('guest cart', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('ignores tampered or broken localStorage data', () => {
    expect(parseGuestCart('not json')).toEqual({ items: [] });
    expect(
      parseGuestCart(
        JSON.stringify({
          items: [
            { productId: P1, quantity: 1e9 },
            { productId: '../../admin', quantity: 1 },
            // UUID-shaped but not RFC 4122: the backend's @IsUUID() would 400 the whole merge
            { productId: '12345678-1234-1234-1234-123456789012', quantity: 1 },
            { productId: P2, quantity: -5 },
          ],
        }),
      ),
    ).toEqual({
      items: [
        { productId: P1, quantity: 100 },
        { productId: P2, quantity: 1 },
      ],
    });
  });

  it('caps quantity by stock and persists to localStorage', () => {
    const store = makeStore();
    store.dispatch(guestItemAdded({ productId: P1, quantity: 2, max: 3 }));
    store.dispatch(guestItemAdded({ productId: P1, quantity: 2, max: 3 }));
    expect(store.getState().guestCart.items).toEqual([
      { productId: P1, quantity: 3 },
    ]);
    expect(
      parseGuestCart(localStorage.getItem(GUEST_CART_STORAGE_KEY)),
    ).toEqual({ items: [{ productId: P1, quantity: 3 }] });
  });

  it('merges into the account cart after login and clears the guest cart', async () => {
    const requests: unknown[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (req: Request) => {
        requests.push(await req.json());
        return json({
          cart: { items: [], totalQuantity: 2, totalAmount: 10 },
          adjustments: [],
        });
      }),
    );
    const store = makeStore();
    store.dispatch(guestItemAdded({ productId: P1, quantity: 2 }));
    store.dispatch(login());

    await vi.waitFor(() =>
      expect(store.getState().guestCart.items).toEqual([]),
    );
    expect(requests).toEqual([{ items: [{ productId: P1, quantity: 2 }] }]);
    expect(
      cartApi.endpoints.getCart.select()(store.getState()).data?.totalQuantity,
    ).toBe(2);
    expect(localStorage.getItem(GUEST_CART_STORAGE_KEY)).toBeNull();
  });

  it('retries a failed merge, keeps the cart on 404 and tells the user', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(async () =>
      json({ statusCode: 404, message: 'Not Found' }, 404),
    );
    vi.stubGlobal('fetch', fetchMock);
    const store = makeStore();
    store.dispatch(guestItemAdded({ productId: P1, quantity: 1 }));
    store.dispatch(login());
    await vi.advanceTimersByTimeAsync(5000);
    vi.useRealTimers();

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(store.getState().guestCart.items).toHaveLength(1);
    expect(store.getState().guestCart.merging).toBe(false);
    expect(JSON.stringify(store.getState().notifications)).toContain(
      'Не вдалося перенести кошик',
    );
  });

  it('on a 400 merge clears the guest cart without retrying and tells the user once', async () => {
    const fetchMock = vi.fn(async () =>
      json(
        { statusCode: 400, message: ['items.0.productId must be a UUID'] },
        400,
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const store = makeStore();
    store.dispatch(guestItemAdded({ productId: P1, quantity: 1 }));
    store.dispatch(login());

    await vi.waitFor(() =>
      expect(store.getState().guestCart.items).toEqual([]),
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const notices = JSON.stringify(store.getState().notifications);
    expect(notices.match(/Не вдалося перенести кошик/g)).toHaveLength(1);
    expect(notices).not.toContain('"severity":"error"');
  });

  it('does not merge for admins', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const store = makeStore();
    store.dispatch(guestItemAdded({ productId: P1, quantity: 1 }));
    store.dispatch(login('ADMIN'));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(guestCartSlice.selectors.selectGuestQuantity(store.getState())).toBe(
      1,
    );
  });
});
