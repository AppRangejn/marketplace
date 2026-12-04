import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import {
  OUTBOX_BATCH_SIZE,
  OUTBOX_CLEANUP_EVERY_MS,
  OUTBOX_POLL_INTERVAL_MS,
  OUTBOX_RETENTION_MS,
  OutboxEventType,
} from '../../../common/constants/index.js';
import {
  OutboxRecord,
  OutboxRepository,
} from '../../../infrastructure/outbox/outbox.repository.js';
import { OrderQueueService } from './order-queue.service.js';

@Injectable()
export class OrderOutboxRelayService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(OrderOutboxRelayService.name);
  private pollTimer?: NodeJS.Timeout;
  private cleanupTimer?: NodeJS.Timeout;
  private running = false;
  private stopped = false;

  constructor(
    private readonly outbox: OutboxRepository,
    private readonly queue: OrderQueueService,
  ) {}

  onApplicationBootstrap(): void {
    this.schedule(0);
    this.cleanupTimer = setInterval(
      () => void this.cleanup(),
      OUTBOX_CLEANUP_EVERY_MS,
    );
    this.cleanupTimer.unref();
  }

  onApplicationShutdown(): void {
    this.stopped = true;
    clearTimeout(this.pollTimer);
    clearInterval(this.cleanupTimer);
  }

  async relayOnce(): Promise<number> {
    return this.outbox.transaction(async (tx) => {
      const events = await this.outbox.claimBatch(tx, OUTBOX_BATCH_SIZE);
      for (const event of events) {
        try {
          await this.publish(event);
          await this.outbox.markPublished(tx, event.id);
        } catch (err) {
          await this.outbox.markFailed(tx, event.id, (err as Error).message);
          this.logger.warn(
            { event: 'outbox.publish_failed', outboxId: event.id, err },
            'Outbox event publish failed, will retry',
          );
          break;
        }
      }
      return events.length;
    });
  }

  private async publish(event: OutboxRecord): Promise<void> {
    switch (event.type) {
      case OutboxEventType.ORDER_CREATED: {
        const { orderId } = event.payload as { orderId: string };
        await this.queue.enqueueProcessing(orderId, { throwOnError: true });
        return;
      }
      default:
        this.logger.warn(`Unknown outbox event type "${event.type}"`);
    }
  }

  private schedule(delayMs: number): void {
    if (this.stopped) return;
    this.pollTimer = setTimeout(() => void this.tick(), delayMs);
  }

  private async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    let claimed = 0;
    try {
      claimed = await this.relayOnce();
    } catch (err) {
      this.logger.warn(
        { event: 'outbox.relay_failed', err },
        'Outbox relay iteration failed',
      );
    } finally {
      this.running = false;
      this.schedule(
        claimed === OUTBOX_BATCH_SIZE ? 0 : OUTBOX_POLL_INTERVAL_MS,
      );
    }
  }

  private async cleanup(): Promise<void> {
    const removed = await this.outbox
      .deletePublishedBefore(new Date(Date.now() - OUTBOX_RETENTION_MS))
      .catch(() => 0);
    if (removed) {
      this.logger.log(
        { event: 'outbox.cleaned', removed },
        'Old outbox events removed',
      );
    }
  }
}
