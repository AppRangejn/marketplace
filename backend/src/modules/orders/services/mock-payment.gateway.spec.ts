import { MockPaymentGateway } from './mock-payment.gateway.js';

function setup(failureRate = 0) {
  const store = new Map<string, string>();
  const redis = {
    get: vi.fn((key: string) => Promise.resolve(store.get(key) ?? null)),
    set: vi.fn((key: string, value: string, ...args: unknown[]) => {
      if (args.includes('NX') && store.has(key)) return Promise.resolve(null);
      store.set(key, value);
      return Promise.resolve('OK');
    }),
  };
  const config = {
    get: () => ({ delayMs: 0, failureRate }),
  };
  const gateway = new MockPaymentGateway(config as never, redis as never);
  return { gateway, redis };
}

describe('MockPaymentGateway', () => {
  it('returns the same result for a retried charge of the same order', async () => {
    const { gateway } = setup();
    const first = await gateway.charge({ orderId: 'o1', amount: '10.00' });
    const retry = await gateway.charge({ orderId: 'o1', amount: '10.00' });

    expect(first.success).toBe(true);
    expect(retry).toEqual(first);
  });

  it('charges different orders independently', async () => {
    const { gateway } = setup();
    const a = await gateway.charge({ orderId: 'o1', amount: '10.00' });
    const b = await gateway.charge({ orderId: 'o2', amount: '10.00' });
    expect(a).not.toEqual(b);
  });

  it('still charges when the idempotency store is down', async () => {
    const { gateway, redis } = setup();
    redis.get.mockRejectedValue(new Error('down'));
    redis.set.mockRejectedValue(new Error('down'));
    await expect(
      gateway.charge({ orderId: 'o1', amount: '10.00' }),
    ).resolves.toMatchObject({ success: true });
  });
});
