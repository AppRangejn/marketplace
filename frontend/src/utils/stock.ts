import { LOW_STOCK_THRESHOLD } from '../constants/product.constants';

export type StockState = 'in' | 'low' | 'out';

export function getStockState(stock: number): StockState {
  if (stock <= 0) return 'out';
  if (stock <= LOW_STOCK_THRESHOLD) return 'low';
  return 'in';
}
