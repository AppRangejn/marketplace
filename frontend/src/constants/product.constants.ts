import type { ProductSort, ProductStatusFilter } from '../types/product.types';

export const PRODUCT_SORT_OPTIONS: Array<{
  value: ProductSort;
  label: string;
}> = [
  { value: 'newest', label: 'Новинки' },
  { value: 'price_asc', label: 'Від дешевих до дорогих' },
  { value: 'price_desc', label: 'Від дорогих до дешевих' },
];

export const PRODUCT_STATUS_OPTIONS: Array<{
  value: ProductStatusFilter;
  label: string;
}> = [
  { value: 'all', label: 'Усі' },
  { value: 'active', label: 'Активні' },
  { value: 'archived', label: 'Архівні' },
];

export const LOW_STOCK_THRESHOLD = 5;
export const MAX_PRODUCT_PRICE = 10_000_000;
export const MAX_PRODUCT_STOCK = 1_000_000;
export const MAX_CART_ITEM_QUANTITY = 100;
export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];
export const MAX_IMAGE_SIZE_MB = 5;
export const SEARCH_SUGGESTIONS_LIMIT = 6;
export const SEARCH_MAX_LENGTH = 100;
export const SIMILAR_PRODUCTS_LIMIT = 4;
