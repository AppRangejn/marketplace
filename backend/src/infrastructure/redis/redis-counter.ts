import { Logger } from '@nestjs/common';
import type { Redis } from 'ioredis';

const HIT_SCRIPT = `
local hits = redis.call('INCR', KEYS[1])
if hits == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
return hits
`;

const MAX_MEMORY_KEYS = 10_000;
const WARN_EVERY_MS = 60_000;

export class RedisCounter {
  private readonly logger = new Logger(RedisCounter.name);
  private readonly memory = new Map<
    string,
    { hits: number; expiresAt: number }
  >();
  private lastWarnAt = 0;

  constructor(
    private readonly redis: Redis,
    private readonly prefix: string,
  ) {}

  async get(key: string): Promise<number> {
    try {
      return Number((await this.redis.get(this.prefix + key)) ?? 0);
    } catch (err) {
      this.warn(err as Error);
      const entry = this.memory.get(key);
      return entry && entry.expiresAt > Date.now() ? entry.hits : 0;
    }
  }

  async hit(key: string, ttlMs: number): Promise<number> {
    try {
      return Number(
        await this.redis.eval(HIT_SCRIPT, 1, this.prefix + key, ttlMs),
      );
    } catch (err) {
      this.warn(err as Error);
      return this.hitInMemory(key, ttlMs);
    }
  }

  async reset(key: string): Promise<void> {
    this.memory.delete(key);
    try {
      await this.redis.del(this.prefix + key);
    } catch (err) {
      this.warn(err as Error);
    }
  }

  private hitInMemory(key: string, ttlMs: number): number {
    const now = Date.now();
    const entry = this.memory.get(key);
    if (entry && entry.expiresAt > now) {
      entry.hits += 1;
      return entry.hits;
    }
    if (this.memory.size >= MAX_MEMORY_KEYS) {
      for (const [k, v] of this.memory) {
        if (v.expiresAt <= now) this.memory.delete(k);
      }
      if (this.memory.size >= MAX_MEMORY_KEYS) {
        this.memory.delete(this.memory.keys().next().value!);
      }
    }
    this.memory.set(key, { hits: 1, expiresAt: now + ttlMs });
    return 1;
  }

  private warn(err: Error): void {
    if (Date.now() - this.lastWarnAt < WARN_EVERY_MS) return;
    this.lastWarnAt = Date.now();
    this.logger.warn(`Redis unavailable, counting in memory: ${err.message}`);
  }
}
