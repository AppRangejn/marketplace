export class TopProductDto {
  productId: string;
  name: string;
  unitsSold: number;
  revenue: number;
}

export class SalesSummaryDto {
  from: Date;
  to: Date;
  revenue: number;
  ordersCount: number;
  averageOrderValue: number;
  itemsSold: number;
  cancelledCount: number;
  topProducts: TopProductDto[];
}

export class DailySalesDto {
  date: string;
  revenue: number;
  orders: number;
}

export class SalesByDayDto {
  from: Date;
  to: Date;
  days: DailySalesDto[];
}
