import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../../config/app-config.service.js';

export interface ChargeRequest {
  orderId: string;
  amount: string;
}

export type ChargeResult =
  { success: true; providerRef: string } | { success: false; reason: string };

@Injectable()
export class MockPaymentGateway {
  constructor(private readonly config: AppConfigService) {}

  async charge(_request: ChargeRequest): Promise<ChargeResult> {
    const { delayMs, failureRate } = this.config.get('payment');
    if (delayMs > 0) await sleep(delayMs);

    if (Math.random() < failureRate) {
      return { success: false, reason: 'банк відхилив платіж' };
    }
    return { success: true, providerRef: `pay_${randomUUID()}` };
  }
}
