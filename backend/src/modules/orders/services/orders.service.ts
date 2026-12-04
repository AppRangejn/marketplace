import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, Prisma } from '../../../generated/prisma/client.js';
import {
  endOfDayInZone,
  startOfDayInZone,
} from '../../../common/utils/date-range.util.js';
import { escapeLike } from '../../../common/utils/like.util.js';
import { AppConfigService } from '../../../config/app-config.service.js';
import {
  buildPaginationMeta,
  toSkipTake,
} from '../../../common/utils/pagination.util.js';
import { AdminOrderQueryDto, OrderQueryDto } from '../dto/order-query.dto.js';
import {
  OrderListResponseDto,
  OrderResponseDto,
  type OrderView,
} from '../dto/order-response.dto.js';
import { UpdateOrderStatusDto } from '../dto/update-order-status.dto.js';
import { OrdersRepository, OrderWithDetails } from '../orders.repository.js';
import { OrderStatusService } from './order-status.service.js';

@Injectable()
export class OrdersService {
  private readonly timeZone: string;

  constructor(
    private readonly orders: OrdersRepository,
    private readonly status: OrderStatusService,
    config: AppConfigService,
  ) {
    this.timeZone = config.get('timeZone');
  }

  findMine(
    userId: string,
    query: OrderQueryDto,
  ): Promise<OrderListResponseDto> {
    return this.findPage(
      { userId, ...(query.status && { status: query.status }) },
      query,
      'customer',
    );
  }

  async getMine(userId: string, orderId: string): Promise<OrderResponseDto> {
    return OrderResponseDto.from(await this.getOwned(userId, orderId));
  }

  async cancelMine(
    userId: string,
    orderId: string,
    reason?: string,
  ): Promise<OrderResponseDto> {
    await this.getOwned(userId, orderId);
    const order = await this.status.change({
      orderId,
      to: OrderStatus.CANCELLED,
      actor: 'customer',
      changedById: userId,
      reason: reason ?? 'Скасовано покупцем',
    });
    return OrderResponseDto.from(order);
  }

  findAll(query: AdminOrderQueryDto): Promise<OrderListResponseDto> {
    const where: Prisma.OrderWhereInput = {
      ...(query.status && { status: query.status }),
      ...(query.userId && { userId: query.userId }),
      ...(query.customerEmail && {
        user: {
          email: {
            contains: escapeLike(query.customerEmail),
            mode: 'insensitive',
          },
        },
      }),
      ...((query.from || query.to) && {
        createdAt: {
          ...(query.from && {
            gte: DATE_ONLY.test(query.from)
              ? startOfDayInZone(query.from, this.timeZone)
              : new Date(query.from),
          }),
          ...(query.to && {
            lte: DATE_ONLY.test(query.to)
              ? endOfDayInZone(query.to, this.timeZone)
              : new Date(query.to),
          }),
        },
      }),
    };
    return this.findPage(where, query, 'admin');
  }

  async getById(orderId: string): Promise<OrderResponseDto> {
    const order = await this.orders.findById(orderId);
    if (!order) throw new NotFoundException('Order not found');
    return OrderResponseDto.from(order, 'admin');
  }

  async updateStatus(
    adminId: string,
    orderId: string,
    dto: UpdateOrderStatusDto,
  ): Promise<OrderResponseDto> {
    const order = await this.status.change({
      orderId,
      to: dto.status,
      actor: 'admin',
      changedById: adminId,
      reason: dto.reason,
    });
    return OrderResponseDto.from(order, 'admin');
  }

  private async getOwned(
    userId: string,
    orderId: string,
  ): Promise<OrderWithDetails> {
    const order = await this.orders.findById(orderId);
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId)
      throw new ForbiddenException('You can access only your own orders');
    return order;
  }

  private async findPage(
    where: Prisma.OrderWhereInput,
    { page, limit }: { page: number; limit: number },
    view: OrderView,
  ): Promise<OrderListResponseDto> {
    const { skip, take } = toSkipTake(page, limit);
    const { items, total } = await this.orders.findPage(where, skip, take);
    return {
      items: items.map((o) => OrderResponseDto.from(o, view)),
      meta: buildPaginationMeta(page, limit, total),
    };
  }
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
