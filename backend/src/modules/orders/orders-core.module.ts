import { Module } from '@nestjs/common';
import { ProductsModule } from '../products/products.module.js';
import { OrdersRepository } from './orders.repository.js';
import { OrderStatusService } from './services/order-status.service.js';

@Module({
  imports: [ProductsModule],
  providers: [OrdersRepository, OrderStatusService],
  exports: [OrdersRepository, OrderStatusService, ProductsModule],
})
export class OrdersCoreModule {}
