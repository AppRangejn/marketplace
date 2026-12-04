import { Module } from '@nestjs/common';
import { OrdersCoreModule } from './orders-core.module.js';
import { OrderProcessor } from './processors/order.processor.js';
import { MockPaymentGateway } from './services/mock-payment.gateway.js';
import { OrderOutboxRelayService } from './services/order-outbox-relay.service.js';
import { OrderProcessingService } from './services/order-processing.service.js';
import { OrderQueueService } from './services/order-queue.service.js';

@Module({
  imports: [OrdersCoreModule],
  providers: [
    OrderQueueService,
    OrderProcessingService,
    MockPaymentGateway,
    OrderOutboxRelayService,
    OrderProcessor,
  ],
})
export class OrdersWorkerModule {}
