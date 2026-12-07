import { createHash } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Redis } from 'ioredis';
import { AppConfigService } from '../../config/app-config.service.js';
import {
  CATALOG_CACHE_PREFIX,
  CATALOG_CACHE_VERSION_KEY,
  CATALOG_SCOPE,
  REDIS_CLIENT,
} from '../../common/constants/index.js';

@Injectable()
export class CatalogCacheService {
  private readonly logger = new Logger(CatalogCacheService.name);
  private readonly ttlSeconds: number;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    config: AppConfigService,
  ) {
    this.ttlSeconds = config.get('cache').catalogTtlSeconds;
  }

  async wrap<T>(
    scope: string,
    params: unknown,
    loader: () => Promise<T>,
  ): Promise<T> {
    const key = await this.buildKey(scope, params);
    if (key) {
      const cached = await this.safe(() => this.redis.get(key));
      if (cached) return JSON.parse(cached) as T;
    }

    const value = await loader();
    if (key) {
      await this.safe(() =>
        this.redis.set(key, JSON.stringify(value), 'EX', this.ttlSeconds),
      );
    }
    return value;
  }

  async invalidate(): Promise<void> {
    const version = await this.safe(() =>
      this.redis.incr(CATALOG_CACHE_VERSION_KEY),
    );
    if (version !== null)
      this.logger.debug(`Catalog cache invalidated (v${version})`);
  }

  async invalidateProducts(
    ids: string[],
    { lists = false }: { lists?: boolean } = {},
  ): Promise<void> {
    if (!ids.length) return;
    // a product sold out or back in stock changes list pages (inStock filter, badges)
    if (lists) return this.invalidate();
    await Promise.all(
      [...new Set(ids)].map((id) =>
        this.safe(() => this.redis.incr(productVersionKey(id))),
      ),
    );
  }

  private async buildKey(
    scope: string,
    params: unknown,
  ): Promise<string | null> {
    const productId =
      scope === CATALOG_SCOPE.PRODUCT ? (params as { id: string }).id : null;
    const versionKeys = productId
      ? [CATALOG_CACHE_VERSION_KEY, productVersionKey(productId)]
      : [CATALOG_CACHE_VERSION_KEY];
    const versions = await this.safe(() => this.redis.mget(...versionKeys));
    if (versions === null) return null;
    const [catalogVersion, productVersion] = versions;
    const productPart = productId ? `p${productVersion ?? 0}:` : '';
    return `${CATALOG_CACHE_PREFIX}:v${catalogVersion ?? 0}:${scope}:${productPart}${hashParams(params)}`;
  }

  private async safe<T>(op: () => Promise<T>): Promise<T | null> {
    try {
      return await op();
    } catch (err) {
      this.logger.warn(
        `Cache unavailable, falling back to DB: ${(err as Error).message}`,
      );
      return null;
    }
  }
}

function productVersionKey(id: string): string {
  return `${CATALOG_CACHE_PREFIX}:version:${CATALOG_SCOPE.PRODUCT}:${id}`;
}

export function hashParams(params: unknown): string {
  return createHash('sha1')
    .update(stableStringify(params))
    .digest('hex')
    .slice(0, 16);
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object')
    return JSON.stringify(value) ?? 'undefined';
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`;
}
