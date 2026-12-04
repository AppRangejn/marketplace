import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Redis } from 'ioredis';
import { REDIS_CLIENT } from '../../../common/constants/index.js';
import { AppConfigService } from '../../../config/app-config.service.js';
import {
  PAYMENT_IDEMPOTENCY_PREFIX,
  PAYMENT_IDEMPOTENCY_TTL_SECONDS,
} from '../constants/orders.constants.js';

export interface ChargeRequest {
  orderId: string;
  amount: string;
}

export type ChargeResult =
  { success: true; providerRef: string } | { success: false; reason: string };

@Injectable()
export class MockPaymentGateway {
  private readonly logger = new Logger(MockPaymentGateway.name);

  constructor(
    private readonly config: AppConfigService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    const key = `${PAYMENT_IDEMPOTENCY_PREFIX}${request.orderId}`;
    const previous = await this.read(key);
    if (previous) return previous;

    const { delayMs, failureRate } = this.config.get('payment');
    if (delayMs > 0) await sleep(delayMs);
    const result: ChargeResult =
      Math.random() < failureRate
        ? { success: false, reason: 'банк відхилив платіж' }
        : { success: true, providerRef: `pay_${randomUUID()}` };

    const stored = await this.redis
      .set(
        key,
        JSON.stringify(result),
        'EX',
        PAYMENT_IDEMPOTENCY_TTL_SECONDS,
        'NX',
      )
      .catch((err: Error) => {
        this.logger.warn(`Idempotency store unavailable: ${err.message}`);
        return 'OK';
      });
    if (stored === 'OK') return result;
    return (await this.read(key)) ?? result;
  }

  private async read(key: string): Promise<ChargeResult | null> {
    const raw = await this.redis.get(key).catch(() => null);
    return raw ? (JSON.parse(raw) as ChargeResult) : null;
  }
}
