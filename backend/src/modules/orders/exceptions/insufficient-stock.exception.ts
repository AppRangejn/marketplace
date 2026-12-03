import { ConflictException } from '@nestjs/common';

export interface StockShortage {
  productId: string;
  name: string | null;
  requested: number;
  available: number;
  isActive: boolean;
}

export class InsufficientStockException extends ConflictException {
  constructor(readonly items: StockShortage[]) {
    super({
      message: 'Some products are out of stock or unavailable',
      details: { items },
    });
  }
}
