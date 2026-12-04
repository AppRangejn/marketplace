import type { Prisma } from '../../../generated/prisma/client.js';

export enum ProductSort {
  NEWEST = 'newest',
  PRICE_ASC = 'price_asc',
  PRICE_DESC = 'price_desc',
}

export const PRODUCT_SORT_ORDER: Record<
  ProductSort,
  Prisma.ProductOrderByWithRelationInput[]
> = {
  [ProductSort.NEWEST]: [{ createdAt: 'desc' }, { id: 'asc' }],
  [ProductSort.PRICE_ASC]: [{ price: 'asc' }, { id: 'asc' }],
  [ProductSort.PRICE_DESC]: [{ price: 'desc' }, { id: 'asc' }],
};

export enum ProductStatusFilter {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
  ALL = 'all',
}

export const PRODUCT_IMAGE_FIELD = 'image';
export const MAX_PRODUCT_PRICE = 10_000_000;
export const MAX_PRODUCT_STOCK = 1_000_000;

export const FULL_TEXT_MAX_WORDS = 8;
export const FULL_TEXT_MAX_MATCHES = 5000;
export const MAX_IDS_FILTER = 50;
