import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Queue } from 'bullmq';
import { ORDERS_QUEUE, OrderJob } from '../../../common/constants/index.js';
import {
  STALE_NEW_ORDER_AGE_MS,
  STALE_ORDERS_SCHEDULER_ID,
  STALE_ORDERS_SWEEP_EVERY_MS,
} from '../constants/orders.constants.js';
import { OrdersRepository } from '../orders.repository.js';

export interface ProcessOrderJobData {
  orderId: string;
}

@Injectable()
export class OrderQueueService implements OnApplicationBootstrap {
  private readonly logger = new Logger(OrderQueueService.name);

  constructor(
    @InjectQueue(ORDERS_QUEUE)
    private readonly queue: Queue<ProcessOrderJobData>,
    private readonly orders: OrdersRepository,
  ) {}

  async enqueueProcessing(orderId: string): Promise<void> {
    try {
      await this.queue.add(OrderJob.PROCESS, { orderId }, { jobId: orderId });
    } catch (err) {
      this.logger.error(
        { event: 'order.enqueue_failed', orderId, err },
        'Failed to enqueue order processing, the stale orders sweep will retry it',
      );
    }
  }

  async requeueStale(): Promise<number> {
    const ids = await this.orders.findStaleNewOrderIds(
      new Date(Date.now() - STALE_NEW_ORDER_AGE_MS),
    );
    let requeued = 0;
    for (const id of ids) {
      const job = await this.queue.getJob(id);
      if (job) {
        const state = await job.getState();
        if (state !== 'failed' && state !== 'completed') continue;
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
        { name: OrderJob.REQUEUE_STALE, opts: { attempts: 1 } },
      );
      await this.requeueStale();
    } catch (err) {
      this.logger.error(
        { event: 'order.requeue_setup_failed', err },
        'Could not schedule the stale orders sweep',
      );
    }
  }
}
