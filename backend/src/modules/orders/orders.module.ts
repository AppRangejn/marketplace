import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module.js';
import { AdminOrdersController } from './controllers/admin-orders.controller.js';
import { OrdersController } from './controllers/orders.controller.js';
import { OrdersCoreModule } from './orders-core.module.js';
import { CheckoutService } from './services/checkout.service.js';
import { OrdersService } from './services/orders.service.js';

@Module({
  imports: [OrdersCoreModule, CartModule],
  controllers: [OrdersController, AdminOrdersController],
  providers: [CheckoutService, OrdersService],
})
export class OrdersModule {}
