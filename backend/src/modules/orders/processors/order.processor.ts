import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { ORDERS_QUEUE, OrderJob } from '../../../common/constants/index.js';
import { ORDER_PROCESSOR_CONCURRENCY } from '../constants/orders.constants.js';
import { OrderProcessingService } from '../services/order-processing.service.js';
import {
  OrderQueueService,
  type ProcessOrderJobData,
} from '../services/order-queue.service.js';

@Processor(ORDERS_QUEUE, { concurrency: ORDER_PROCESSOR_CONCURRENCY })
export class OrderProcessor extends WorkerHost {
  private readonly logger = new Logger(OrderProcessor.name);

  constructor(
    private readonly processing: OrderProcessingService,
    private readonly queue: OrderQueueService,
  ) {
    super();
  }

  async process(job: Job<ProcessOrderJobData>) {
    switch (job.name) {
      case OrderJob.PROCESS:
        return this.processing.process(job.data.orderId);
      case OrderJob.SWEEP_PENDING:
        return this.queue.sweepPendingOrders();
      default:
        this.logger.warn(`Unknown job "${job.name}" in ${ORDERS_QUEUE} queue`);
        return undefined;
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<ProcessOrderJobData> | undefined, err: Error): void {
    this.logger.error(
      {
        event: 'order.job_failed',
        orderId: job?.data.orderId,
        attempts: job?.attemptsMade,
        err,
      },
      'Order processing job failed',
    );
  }
}
