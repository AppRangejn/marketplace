import { InjectQueue } from '@nestjs/bullmq';
import {
  ConflictException,
  Injectable,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { Queue } from 'bullmq';
import { ORDERS_QUEUE, OrderJob } from '../../../common/constants/index.js';
import { AppConfigService } from '../../../config/app-config.service.js';
import { OrderStatus } from '../../../generated/prisma/client.js';
import {
  PAYMENT_TIMEOUT_REASON,
  STALE_NEW_ORDER_AGE_MS,
  STALE_ORDERS_SCHEDULER_ID,
  STALE_ORDERS_SWEEP_EVERY_MS,
} from '../constants/orders.constants.js';
import { OrdersRepository } from '../orders.repository.js';
import { OrderStatusService } from './order-status.service.js';

export interface ProcessOrderJobData {
  orderId: string;
}

export interface SweepResult {
  expired: number;
  requeued: number;
}

const FINISHED_STATES = new Set(['failed', 'completed']);

@Injectable()
export class OrderQueueService implements OnApplicationBootstrap {
  private readonly logger = new Logger(OrderQueueService.name);
  private readonly paymentTimeoutMs: number;

  constructor(
    @InjectQueue(ORDERS_QUEUE)
    private readonly queue: Queue<ProcessOrderJobData>,
    private readonly orders: OrdersRepository,
    private readonly status: OrderStatusService,
    config: AppConfigService,
  ) {
    this.paymentTimeoutMs = config.get('payment').timeoutMs;
  }

  async enqueueProcessing(
    orderId: string,
    { throwOnError = false } = {},
  ): Promise<void> {
    try {
      await this.queue.add(OrderJob.PROCESS, { orderId }, { jobId: orderId });
    } catch (err) {
      if (throwOnError) throw err;
      this.logger.error(
        { event: 'order.enqueue_failed', orderId, err },
        'Failed to enqueue order processing, the pending orders sweep will retry it',
      );
    }
  }

  async sweepPendingOrders(): Promise<SweepResult> {
    const expired = await this.expireUnpaid();
    const requeued = await this.requeueStale();
    return { expired, requeued };
  }

  async expireUnpaid(): Promise<number> {
    const ids = await this.orders.findStaleNewOrderIds(
      new Date(Date.now() - this.paymentTimeoutMs),
    );
    let expired = 0;
    for (const id of ids) {
      const state = await this.jobState(id);
      if (!state || !FINISHED_STATES.has(state)) continue;
      try {
        await this.status.change({
          orderId: id,
          to: OrderStatus.CANCELLED,
          actor: 'system',
          changedById: null,
          reason: PAYMENT_TIMEOUT_REASON,
        });
        expired++;
      } catch (err) {
        if (!(err instanceof ConflictException)) throw err;
      }
    }
    if (expired) {
      this.logger.warn(
        { event: 'order.reservation_expired', count: expired },
        'Unpaid orders cancelled, stock released',
      );
    }
    return expired;
  }

  async requeueStale(): Promise<number> {
    const ids = await this.orders.findStaleNewOrderIds(
      new Date(Date.now() - STALE_NEW_ORDER_AGE_MS),
    );
    let requeued = 0;
    for (const id of ids) {
      const job = await this.queue.getJob(id);
      if (job) {
        if (!FINISHED_STATES.has(await job.getState())) continue;
        await job.remove();
      }
      await this.enqueueProcessing(id);
      requeued++;
    }
    if (requeued) {
      this.logger.warn(
        { event: 'order.requeue_stale', count: requeued },
        'Re-enqueued stale orders',
      );
    }
    return requeued;
  }

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.queue.upsertJobScheduler(
        STALE_ORDERS_SCHEDULER_ID,
        { every: STALE_ORDERS_SWEEP_EVERY_MS },
        { name: OrderJob.SWEEP_PENDING, opts: { attempts: 1 } },
      );
      await this.sweepPendingOrders();
    } catch (err) {
      this.logger.error(
        { event: 'order.sweep_setup_failed', err },
        'Could not schedule the pending orders sweep',
      );
    }
  }

  private async jobState(id: string): Promise<string | null> {
    const job = await this.queue.getJob(id);
    return job ? job.getState() : null;
  }
}
