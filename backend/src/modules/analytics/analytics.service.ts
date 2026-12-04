import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { toCsv } from '../../common/utils/csv.util.js';
import {
  DateRange,
  resolveDateRange,
} from '../../common/utils/date-range.util.js';
import { toMoney } from '../../common/utils/money.util.js';
import { DateRangeQueryDto } from '../../common/dto/date-range-query.dto.js';
import { REVENUE_STATUSES } from '../orders/constants/orders.constants.js';
import { AppConfigService } from '../../config/app-config.service.js';
import { AnalyticsRepository } from './analytics.repository.js';
import {
  DEFAULT_PERIOD_DAYS,
  DEFAULT_TOP_PRODUCTS,
  MAX_PERIOD_DAYS,
} from './constants/analytics.constants.js';
import { TopProductsQueryDto } from './dto/analytics-query.dto.js';
import {
  SalesByDayDto,
  SalesSummaryDto,
  TopProductDto,
} from './dto/analytics-response.dto.js';

export interface CsvReport {
  fileName: string;
  content: string;
}

@Injectable()
export class AnalyticsService {
  private readonly timeZone: string;

  constructor(
    private readonly analytics: AnalyticsRepository,
    config: AppConfigService,
  ) {
    this.timeZone = config.get('timeZone');
  }

  async summary(query: DateRangeQueryDto): Promise<SalesSummaryDto> {
    const range = this.range(query);
    const [totals, topProducts] = await Promise.all([
      this.analytics.summary(range, REVENUE_STATUSES),
      this.top(range, DEFAULT_TOP_PRODUCTS),
    ]);
    const revenue = new Prisma.Decimal(totals.revenue);
    return {
      from: range.from,
      to: range.to,
      revenue: toMoney(revenue),
      ordersCount: totals.ordersCount,
      averageOrderValue: totals.ordersCount
        ? toMoney(revenue.div(totals.ordersCount))
        : 0,
      itemsSold: totals.itemsSold,
      cancelledCount: totals.cancelledCount,
      topProducts,
    };
  }

  topProducts(query: TopProductsQueryDto): Promise<TopProductDto[]> {
    return this.top(this.range(query), query.limit);
  }

  async salesByDay(query: DateRangeQueryDto): Promise<SalesByDayDto> {
    const range = this.range(query);
    const rows = await this.analytics.salesByDay(
      range,
      REVENUE_STATUSES,
      this.timeZone,
    );
    return {
      from: range.from,
      to: range.to,
      days: rows.map((r) => ({
        date: r.date,
        revenue: toMoney(r.revenue),
        orders: r.orders,
      })),
    };
  }

  async exportCsv(query: DateRangeQueryDto): Promise<CsvReport> {
    const range = this.range(query);
    const lines = await this.analytics.salesLines(range, REVENUE_STATUSES);
    const rows = lines.map((l) => ({
      orderId: l.order.id,
      orderDate: l.order.createdAt.toISOString(),
      status: l.order.status,
      customerEmail: l.order.user.email,
      productId: l.productId,
      productName: l.productName,
      quantity: l.quantity,
      unitPrice: toMoney(l.unitPrice).toFixed(2),
      lineTotal: toMoney(
        new Prisma.Decimal(l.unitPrice).mul(l.quantity),
      ).toFixed(2),
    }));
    const content = toCsv(rows, [
      { key: 'orderId', header: 'Order ID' },
      { key: 'orderDate', header: 'Order date (UTC)' },
      { key: 'status', header: 'Status' },
      { key: 'customerEmail', header: 'Customer email' },
      { key: 'productId', header: 'Product ID' },
      { key: 'productName', header: 'Product' },
      { key: 'quantity', header: 'Quantity' },
      { key: 'unitPrice', header: 'Unit price' },
      { key: 'lineTotal', header: 'Line total' },
    ]);
    return {
      fileName: `sales_${range.fromDay}_${range.toDay}.csv`,
      content,
    };
  }

  private async top(range: DateRange, limit: number): Promise<TopProductDto[]> {
    const rows = await this.analytics.topProducts(
      range,
      REVENUE_STATUSES,
      limit,
    );
    return rows.map((r) => ({
      productId: r.product_id,
      name: r.name,
      unitsSold: r.units_sold,
      revenue: toMoney(r.revenue),
    }));
  }

  private range(query: DateRangeQueryDto): DateRange {
    return resolveDateRange(
      query.from,
      query.to,
      DEFAULT_PERIOD_DAYS,
      MAX_PERIOD_DAYS,
      this.timeZone,
    );
  }
}
