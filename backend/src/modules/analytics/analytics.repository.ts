import { Injectable } from '@nestjs/common';
import { OrderStatus, Prisma } from '../../generated/prisma/client.js';
import type { DateRange } from '../../common/utils/date-range.util.js';
import { PrismaService } from '../../infrastructure/prisma/prisma.service.js';

type Numeric = Prisma.Decimal | string | number;

export interface TopProductRow {
  product_id: string;
  name: string;
  units_sold: number;
  revenue: Numeric;
}

export interface DailySalesRow {
  date: string;
  revenue: Numeric;
  orders: number;
}

@Injectable()
export class AnalyticsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async summary(range: DateRange, statuses: readonly OrderStatus[]) {
    const where: Prisma.OrderWhereInput = {
      status: { in: [...statuses] },
      createdAt: { gte: range.from, lte: range.to },
    };
    const [orders, items, cancelledCount] = await this.prisma.$transaction([
      this.prisma.order.aggregate({
        where,
        _sum: { totalAmount: true },
        _count: { _all: true },
      }),
      this.prisma.orderItem.aggregate({
        where: { order: where },
        _sum: { quantity: true },
      }),
      this.prisma.order.count({
        where: {
          status: OrderStatus.CANCELLED,
          createdAt: { gte: range.from, lte: range.to },
        },
      }),
    ]);
    return {
      revenue: orders._sum.totalAmount ?? 0,
      ordersCount: orders._count._all,
      itemsSold: items._sum.quantity ?? 0,
      cancelledCount,
    };
  }

  topProducts(
    range: DateRange,
    statuses: readonly OrderStatus[],
    limit: number,
  ) {
    return this.prisma.$queryRaw<TopProductRow[]>`
      SELECT oi.product_id,
             MAX(oi.product_name)               AS name,
             SUM(oi.quantity)::int              AS units_sold,
             SUM(oi.quantity * oi.unit_price)   AS revenue
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.status IN (${Prisma.join(statuses.map((s) => Prisma.sql`${s}::"OrderStatus"`))})
        AND o.created_at >= ${range.from} AND o.created_at <= ${range.to}
      GROUP BY oi.product_id
      ORDER BY units_sold DESC, revenue DESC
      LIMIT ${limit}`;
  }

  salesByDay(
    range: DateRange,
    statuses: readonly OrderStatus[],
    timeZone: string,
  ) {
    return this.prisma.$queryRaw<DailySalesRow[]>`
      SELECT to_char(d.day, 'YYYY-MM-DD')        AS date,
             COALESCE(SUM(o.total_amount), 0)    AS revenue,
             COUNT(o.id)::int                    AS orders
      FROM generate_series(${range.fromDay}::date, ${range.toDay}::date, interval '1 day') AS d(day)
      LEFT JOIN orders o
        ON o.created_at >= ${range.from}
       AND o.created_at <= ${range.to}
       AND ((o.created_at AT TIME ZONE 'UTC') AT TIME ZONE ${timeZone})::date = d.day::date
       AND o.status IN (${Prisma.join(statuses.map((s) => Prisma.sql`${s}::"OrderStatus"`))})
      GROUP BY d.day
      ORDER BY d.day`;
  }

  salesLines(range: DateRange, statuses: readonly OrderStatus[]) {
    return this.prisma.orderItem.findMany({
      where: {
        order: {
          status: { in: [...statuses] },
          createdAt: { gte: range.from, lte: range.to },
        },
      },
      orderBy: [{ order: { createdAt: 'asc' } }, { productName: 'asc' }],
      select: {
        productId: true,
        productName: true,
        quantity: true,
        unitPrice: true,
        order: {
          select: {
            id: true,
            createdAt: true,
            status: true,
            user: { select: { email: true } },
          },
        },
      },
    });
  }
}
