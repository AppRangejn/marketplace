import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module.js';
import { ProductsModule } from '../products/products.module.js';
import { AdminOrdersController } from './controllers/admin-orders.controller.js';
import { OrdersController } from './controllers/orders.controller.js';
import { OrdersRepository } from './orders.repository.js';
import { OrderProcessor } from './processors/order.processor.js';
import { CheckoutService } from './services/checkout.service.js';
import { MockPaymentGateway } from './services/mock-payment.gateway.js';
import { OrderProcessingService } from './services/order-processing.service.js';
import { OrderQueueService } from './services/order-queue.service.js';
import { OrderStatusService } from './services/order-status.service.js';
import { OrdersService } from './services/orders.service.js';

@Module({
  imports: [CartModule, ProductsModule],
  controllers: [OrdersController, AdminOrdersController],
  providers: [
    OrdersRepository,
    CheckoutService,
    OrdersService,
    OrderStatusService,
    OrderQueueService,
    OrderProcessingService,
    MockPaymentGateway,
    OrderProcessor,
  ],
})
export class OrdersModule {}
