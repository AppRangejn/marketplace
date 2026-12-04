import type { PaginationQuery } from './api.types';

export type ProductSort = 'newest' | 'price_asc' | 'price_desc';
export type ProductStatusFilter = 'active' | 'archived' | 'all';

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  inStock: boolean;
  imageUrl: string | null;
  isActive: boolean;
  category: ProductCategory;
  createdAt: string;
  updatedAt: string;
}

export interface ProductQuery extends PaginationQuery {
  search?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort?: ProductSort;
  ids?: string;
}

export interface AdminProductQuery extends ProductQuery {
  status?: ProductStatusFilter;
}

export interface ProductInput {
  name: string;
  description: string;
  price: number;
  stock?: number;
  expectedStock?: number;
  categoryId: string;
  imageUrl?: string | null;
  isActive?: boolean;
}
