import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  OrderStatus,
  PaymentStatus,
  Prisma,
} from '../../../generated/prisma/client.js';
import { CatalogCacheService } from '../../../infrastructure/cache/catalog-cache.service.js';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service.js';
import { ProductsRepository } from '../../products/products.repository.js';
import {
  RESTOCK_ON_CANCEL_FROM,
  StatusActor,
} from '../constants/orders.constants.js';
import { OrderStatusPolicy } from '../order-status.policy.js';
import { OrdersRepository, OrderWithDetails } from '../orders.repository.js';

export interface StatusChange {
  orderId: string;
  to: OrderStatus;
  actor: StatusActor;
  changedById: string | null;
  reason?: string;
  inTransaction?: (
    tx: Prisma.TransactionClient,
    from: OrderStatus,
  ) => Promise<void>;
}

/** Products whose stock a cancellation returned; backInStock: one of them was sold out. */
interface Restocked {
  ids: string[];
  backInStock: boolean;
}

@Injectable()
export class OrderStatusService {
  private readonly logger = new Logger(OrderStatusService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersRepository,
    private readonly products: ProductsRepository,
    private readonly cache: CatalogCacheService,
  ) {}

  async change(change: StatusChange): Promise<OrderWithDetails> {
    const { orderId, to, actor, changedById, reason } = change;
    let from: OrderStatus | undefined;
    let restocked: Restocked = { ids: [], backInStock: false };

    const order = await this.prisma.$transaction(async (tx) => {
      const current = await this.orders.lockStatus(tx, orderId);
      if (!current) throw new NotFoundException('Order not found');
      from = current.status;

      OrderStatusPolicy.assertTransition(actor, from, to);
      if (!(await this.orders.updateStatusIf(tx, orderId, from, to))) {
        throw new ConflictException(
          'Order status was changed concurrently, please retry',
        );
      }
      await this.orders.addHistory(tx, {
        orderId,
        fromStatus: from,
        toStatus: to,
        changedById,
        reason,
      });

      if (to === OrderStatus.CANCELLED) {
        restocked = await this.onCancelled(tx, orderId, from, reason);
      }
      await change.inTransaction?.(tx, from);
      return (await this.orders.findById(orderId, tx))!;
    });

    if (restocked.ids.length) {
      await this.cache.invalidateProducts(restocked.ids, {
        lists: restocked.backInStock,
      });
    }
    this.logger.log(
      {
        event: 'order.status_changed',
        orderId,
        from,
        to,
        actor,
        changedById,
        reason,
        restocked: restocked.ids.length > 0,
      },
      `Order status changed ${from} → ${to}`,
    );
    return order;
  }

  private async onCancelled(
    tx: Prisma.TransactionClient,
    orderId: string,
    from: OrderStatus,
    reason: string | undefined,
  ): Promise<Restocked> {
    const order = await this.orders.findById(orderId, tx);
    const payment = order?.payment;
    if (payment?.status === PaymentStatus.SUCCEEDED) {
      await this.orders.updatePayment(tx, orderId, {
        status: PaymentStatus.REFUNDED,
      });
    } else if (payment?.status === PaymentStatus.PENDING) {
      await this.orders.updatePayment(tx, orderId, {
        status: PaymentStatus.FAILED,
        failureReason: reason ?? 'Замовлення скасовано',
      });
    }

    if (!RESTOCK_ON_CANCEL_FROM.includes(from)) {
      return { ids: [], backInStock: false };
    }
    const items = await this.orders.findItems(tx, orderId);
    let backInStock = false;
    for (const item of items) {
      const stock = await this.products.incrementStock(
        tx,
        item.productId,
        item.quantity,
      );
      if (stock === item.quantity) backInStock = true;
    }
    return { ids: items.map((i) => i.productId), backInStock };
  }
}
