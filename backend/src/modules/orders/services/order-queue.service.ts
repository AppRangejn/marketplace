import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Queue } from 'bullmq';
import { ORDERS_QUEUE, OrderJob } from '../../../common/constants/index.js';
import { STALE_NEW_ORDER_AGE_MS } from '../constants/orders.constants.js';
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
        'Failed to enqueue order processing — will be retried on startup',
      );
    }
  }

  async onApplicationBootstrap(): Promise<void> {
    const ids = await this.orders
      .findStaleNewOrderIds(new Date(Date.now() - STALE_NEW_ORDER_AGE_MS))
      .catch(() => []);
    if (!ids.length) return;
    this.logger.warn(
      { event: 'order.requeue_stale', count: ids.length },
      'Re-enqueueing stale orders',
    );
    await Promise.all(ids.map((id) => this.enqueueProcessing(id)));
  }
}
