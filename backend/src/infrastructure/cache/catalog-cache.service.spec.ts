import { CatalogCacheService, hashParams } from './catalog-cache.service.js';

function createRedis() {
  const store = new Map<string, string>();
  return {
    store,
    status: 'ready',
    get: vi.fn(async (k: string) => store.get(k) ?? null),
    mget: vi.fn(async (...keys: string[]) =>
      keys.map((k) => store.get(k) ?? null),
    ),
    set: vi.fn(async (k: string, v: string) => {
      store.set(k, v);
      return 'OK';
    }),
    del: vi.fn(async (...keys: string[]) => {
      keys.forEach((k) => store.delete(k));
      return keys.length;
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

  it('invalidateProducts() drops only the given product pages, lists stay cached', async () => {
    const redis = createRedis();
    const cache = new CatalogCacheService(redis as never, config as never);
    const list = vi.fn().mockResolvedValue({ items: [] });
    const one = vi.fn().mockResolvedValue({ id: 'p1' });
    const other = vi.fn().mockResolvedValue({ id: 'p2' });

    await cache.wrap('products:list', { page: 1 }, list);
    await cache.wrap('products:one', { id: 'p1' }, one);
    await cache.wrap('products:one', { id: 'p2' }, other);
    await cache.invalidateProducts(['p1']);
    await cache.wrap('products:list', { page: 1 }, list);
    await cache.wrap('products:one', { id: 'p1' }, one);
    await cache.wrap('products:one', { id: 'p2' }, other);

    expect(list).toHaveBeenCalledTimes(1);
    expect(one).toHaveBeenCalledTimes(2);
    expect(other).toHaveBeenCalledTimes(1);
  });

  it('invalidateProducts(ids, { lists: true }) drops list pages as well', async () => {
    const redis = createRedis();
    const cache = new CatalogCacheService(redis as never, config as never);
    const list = vi.fn().mockResolvedValue({ items: [] });

    await cache.wrap('products:list', { page: 1 }, list);
    await cache.invalidateProducts(['p1'], { lists: true });
    await cache.wrap('products:list', { page: 1 }, list);

    expect(list).toHaveBeenCalledTimes(2);
  });

  it('a stale read cached after invalidateProducts() is not served', async () => {
    const redis = createRedis();
    const cache = new CatalogCacheService(redis as never, config as never);
    const staleLoader = vi.fn(async () => {
      await cache.invalidateProducts(['p1']);
      return { id: 'p1', stock: 5 };
    });
    const freshLoader = vi.fn().mockResolvedValue({ id: 'p1', stock: 4 });

    await cache.wrap('products:one', { id: 'p1' }, staleLoader);

    await expect(
      cache.wrap('products:one', { id: 'p1' }, freshLoader),
    ).resolves.toEqual({ id: 'p1', stock: 4 });
    expect(freshLoader).toHaveBeenCalledTimes(1);
  });

  it('falls back to the loader when Redis is down', async () => {
    const redis = createRedis();
    redis.status = 'reconnecting';
    redis.get.mockRejectedValue(new Error('ECONNREFUSED'));
    redis.mget.mockRejectedValue(new Error('ECONNREFUSED'));
    redis.incr.mockRejectedValue(new Error('ECONNREFUSED'));
    redis.set.mockRejectedValue(new Error('ECONNREFUSED'));
    const cache = new CatalogCacheService(redis as never, config as never);

    await expect(
      cache.wrap('products', {}, async () => 'from-db'),
    ).resolves.toBe('from-db');
    await expect(cache.invalidate()).resolves.toBeUndefined();
    await expect(cache.invalidateProducts(['p1'])).resolves.toBeUndefined();
  });

  it('hashes params independently of key order and undefined values', () => {
    expect(hashParams({ a: 1, b: 2, c: undefined })).toBe(
      hashParams({ b: 2, a: 1 }),
    );
    expect(hashParams({ a: 1 })).not.toBe(hashParams({ a: 2 }));
  });
});
