import { CatalogCacheService, hashParams } from './catalog-cache.service.js';

function createRedis() {
  const store = new Map<string, string>();
  return {
    store,
    status: 'ready',
    get: vi.fn(async (k: string) => store.get(k) ?? null),
    set: vi.fn(async (k: string, v: string) => {
      store.set(k, v);
      return 'OK';
    }),
    incr: vi.fn(async (k: string) => {
      const next = Number(store.get(k) ?? 0) + 1;
      store.set(k, String(next));
      return next;
    }),
  };
}

const config = { get: () => ({ catalogTtlSeconds: 60 }) };

describe('CatalogCacheService', () => {
  it('serves the second call from cache', async () => {
    const redis = createRedis();
    const cache = new CatalogCacheService(redis as never, config as never);
    const loader = vi.fn().mockResolvedValue({ items: [1] });

    await cache.wrap('products', { page: 1 }, loader);
    const second = await cache.wrap('products', { page: 1 }, loader);

    expect(second).toEqual({ items: [1] });
    expect(loader).toHaveBeenCalledTimes(1);
    expect(redis.set).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      'EX',
      60,
    );
  });

  it('invalidate() makes every existing entry stale', async () => {
    const redis = createRedis();
    const cache = new CatalogCacheService(redis as never, config as never);
    const loader = vi
      .fn()
      .mockResolvedValueOnce('old')
      .mockResolvedValueOnce('new');

    await cache.wrap('products', {}, loader);
    await cache.invalidate();

    await expect(cache.wrap('products', {}, loader)).resolves.toBe('new');
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('falls back to the loader when Redis is down', async () => {
    const redis = createRedis();
    redis.status = 'reconnecting';
    redis.get.mockRejectedValue(new Error('ECONNREFUSED'));
    redis.set.mockRejectedValue(new Error('ECONNREFUSED'));
    const cache = new CatalogCacheService(redis as never, config as never);

    await expect(
      cache.wrap('products', {}, async () => 'from-db'),
    ).resolves.toBe('from-db');
    await expect(cache.invalidate()).resolves.toBeUndefined();
  });

  it('hashes params independently of key order and undefined values', () => {
    expect(hashParams({ a: 1, b: 2, c: undefined })).toBe(
      hashParams({ b: 2, a: 1 }),
    );
    expect(hashParams({ a: 1 })).not.toBe(hashParams({ a: 2 }));
  });
});
