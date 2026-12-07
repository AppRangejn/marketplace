import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { CatalogCacheService } from '../../../infrastructure/cache/catalog-cache.service.js';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service.js';
import { CartRepository } from '../../cart/cart.repository.js';
import {
  ProductsRepository,
  ReservedProduct,
} from '../../products/products.repository.js';
import { CHECKOUT_TRANSACTION_TIMEOUT_MS } from '../constants/orders.constants.js';
import { CheckoutDto } from '../dto/checkout.dto.js';
import { OrderResponseDto } from '../dto/order-response.dto.js';
import { InsufficientStockException } from '../exceptions/insufficient-stock.exception.js';
import { OutboxEventType } from '../../../common/constants/index.js';
import { OutboxRepository } from '../../../infrastructure/outbox/outbox.repository.js';
import { OrdersRepository, OrderWithDetails } from '../orders.repository.js';

interface CartLine {
  productId: string;
  quantity: number;
}

@Injectable()
export class CheckoutService {
  private readonly logger = new Logger(CheckoutService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cart: CartRepository,
    private readonly products: ProductsRepository,
    private readonly orders: OrdersRepository,
    private readonly outbox: OutboxRepository,
    private readonly cache: CatalogCacheService,
  ) {}

  async checkout(
    userId: string,
    dto: CheckoutDto,
    idempotencyKey?: string,
  ): Promise<OrderResponseDto> {
    if (idempotencyKey) {
      const existing = await this.orders.findByIdempotencyKey(
        userId,
        idempotencyKey,
      );
      if (existing) return OrderResponseDto.from(existing);
    }

    let order: OrderWithDetails;
    let soldOut: boolean;
    try {
      const result = await this.createOrder(userId, dto, idempotencyKey);
      if (result.replay) return OrderResponseDto.from(result.order);
      order = result.order;
      soldOut = result.soldOut;
    } catch (err) {
      const replay =
        idempotencyKey && isUniqueViolation(err)
          ? await this.orders.findByIdempotencyKey(userId, idempotencyKey)
          : null;
      if (replay) return OrderResponseDto.from(replay);
      throw err;
    }

    this.logger.log(
      {
        event: 'order.created',
        orderId: order.id,
        userId,
        totalAmount: order.totalAmount.toString(),
        items: order.items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        })),
      },
      'Order created',
    );

    await this.cache.invalidateProducts(
      order.items.map((i) => i.productId),
      { lists: soldOut },
    );
    return OrderResponseDto.from(order);
  }

  private createOrder(
    userId: string,
    dto: CheckoutDto,
    idempotencyKey: string | undefined,
  ): Promise<{ order: OrderWithDetails; replay: boolean; soldOut: boolean }> {
    return this.prisma.$transaction(
      async (tx) => {
        await this.cart.lockForCheckout(userId, tx);
        if (idempotencyKey) {
          const existing = await this.orders.findByIdempotencyKey(
            userId,
            idempotencyKey,
            tx,
          );
          if (existing)
            return { order: existing, replay: true, soldOut: false };
        }
        const lines = await this.cart.findItemsForCheckout(userId, tx);
        if (!lines.length) throw new BadRequestException('Cart is empty');

        const reserved = await this.reserveStock(tx, lines);
        const items = lines.map((line) => {
          const product = reserved.get(line.productId)!;
          return {
            productId: product.id,
            productName: product.name,
            unitPrice: product.price,
            quantity: line.quantity,
          };
        });
        const totalAmount = items.reduce(
          (sum, i) => sum.add(new Prisma.Decimal(i.unitPrice).mul(i.quantity)),
          new Prisma.Decimal(0),
        );

        if (
          dto.expectedTotal !== undefined &&
          !totalAmount.equals(new Prisma.Decimal(dto.expectedTotal))
        ) {
          throw new ConflictException({
            message: 'Prices changed since the cart was loaded',
            details: {
              reason: 'price_changed',
              expectedTotal: dto.expectedTotal,
              actualTotal: totalAmount.toNumber(),
            },
          });
        }

        const created = await this.orders.create(tx, {
          userId,
          totalAmount,
          shippingAddress: dto.shippingAddress,
          comment: dto.comment,
          idempotencyKey,
          items,
        });
        await this.outbox.add(tx, OutboxEventType.ORDER_CREATED, {
          orderId: created.id,
        });
        await this.cart.removeItems(
          lines.map((l) => l.id),
          tx,
        );
        return {
          order: created,
          replay: false,
          soldOut: [...reserved.values()].some((p) => p.stock === 0),
        };
      },
      { timeout: CHECKOUT_TRANSACTION_TIMEOUT_MS },
    );
  }

  private async reserveStock(
    tx: Prisma.TransactionClient,
    lines: CartLine[],
  ): Promise<Map<string, ReservedProduct>> {
    const reserved = new Map<string, ReservedProduct>();
    const failed: CartLine[] = [];

    const ordered = [...lines].sort((a, b) =>
      a.productId.localeCompare(b.productId),
    );
    for (const line of ordered) {
      const product = await this.products.decrementStock(
        tx,
        line.productId,
        line.quantity,
      );
      if (product) reserved.set(line.productId, product);
      else failed.push(line);
    }

    if (failed.length) {
      const availability = await this.products.findAvailability(
        tx,
        failed.map((l) => l.productId),
      );
      const byId = new Map(availability.map((p) => [p.id, p]));
      throw new InsufficientStockException(
        failed.map((line) => {
          const p = byId.get(line.productId);
          return {
            productId: line.productId,
            name: p?.name ?? null,
            requested: line.quantity,
            available: p?.isActive ? p.stock : 0,
            isActive: p?.isActive ?? false,
          };
        }),
      );
    }
    return reserved;
  }
}

function isUniqueViolation(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002'
  );
}
