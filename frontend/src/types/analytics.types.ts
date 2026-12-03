export interface DateRangeQuery {
  from?: string;
  to?: string;
}

export interface TopProduct {
  productId: string;
  name: string;
  unitsSold: number;
  revenue: number;
}

export interface SalesSummary {
  from: string;
  to: string;
  revenue: number;
  ordersCount: number;
  averageOrderValue: number;
  itemsSold: number;
  cancelledCount: number;
  topProducts: TopProduct[];
}

export interface DailySales {
  date: string;
  revenue: number;
  orders: number;
}

export interface SalesByDay {
  from: string;
  to: string;
  days: DailySales[];
}
