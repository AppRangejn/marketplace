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

  /**
   * Drops cached product pages only. Used when stock changes (checkout, restock):
   * lists keep their entries until TTL, stock is re-checked atomically at checkout anyway.
   */
  async invalidateProducts(ids: string[]): Promise<void> {
    if (!ids.length) return;
    const keys = await Promise.all(
      ids.map((id) => this.buildKey(CATALOG_SCOPE.PRODUCT, { id })),
    );
    const existing = keys.filter((k): k is string => k !== null);
    if (existing.length) await this.safe(() => this.redis.del(...existing));
  }

  private async buildKey(
    scope: string,
    params: unknown,
  ): Promise<string | null> {
    const version = await this.safe(() =>
      this.redis.get(CATALOG_CACHE_VERSION_KEY),
    );
    if (version === null && this.redis.status !== 'ready') return null;
    return `${CATALOG_CACHE_PREFIX}:v${version ?? 0}:${scope}:${hashParams(params)}`;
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
