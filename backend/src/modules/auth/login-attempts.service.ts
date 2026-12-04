import { createHash } from 'node:crypto';
import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { Redis } from 'ioredis';
import {
  ACCOUNT_THROTTLE_TTL_MS,
  REDIS_CLIENT,
} from '../../common/constants/index.js';
import { AppConfigService } from '../../config/app-config.service.js';
import { RedisCounter } from '../../infrastructure/redis/redis-counter.js';
import { ACCOUNT_WIDE_LIMIT_FACTOR } from './constants/auth.constants.js';

export const TOO_MANY_LOGIN_ATTEMPTS =
  'Too many login attempts, try again later';

@Injectable()
export class LoginAttemptsService {
  private readonly counter: RedisCounter;
  private readonly perIpLimit: number;
  private readonly perAccountLimit: number;

  constructor(@Inject(REDIS_CLIENT) redis: Redis, config: AppConfigService) {
    this.counter = new RedisCounter(redis, 'login:failed:');
    this.perIpLimit = config.get('throttle').accountLimit;
    this.perAccountLimit = this.perIpLimit * ACCOUNT_WIDE_LIMIT_FACTOR;
  }

  async assertAllowed(email: string, ip: string): Promise<void> {
    const [fromIp, total] = await Promise.all([
      this.counter.get(this.ipKey(email, ip)),
      this.counter.get(this.accountKey(email)),
    ]);
    if (fromIp >= this.perIpLimit || total >= this.perAccountLimit) {
      throw new HttpException(
        TOO_MANY_LOGIN_ATTEMPTS,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  async recordFailure(email: string, ip: string): Promise<void> {
    await Promise.all([
      this.counter.hit(this.ipKey(email, ip), ACCOUNT_THROTTLE_TTL_MS),
      this.counter.hit(this.accountKey(email), ACCOUNT_THROTTLE_TTL_MS),
    ]);
  }

  async recordSuccess(email: string, ip: string): Promise<void> {
    await this.counter.reset(this.ipKey(email, ip));
  }

  private accountKey(email: string): string {
    return `account:${digest(email)}`;
  }

  private ipKey(email: string, ip: string): string {
    return `ip:${digest(email)}:${ip}`;
  }
}

function digest(email: string): string {
  return createHash('sha256')
    .update(email.trim().toLowerCase())
    .digest('hex')
    .slice(0, 32);
}
