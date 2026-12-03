import { Category, Product } from '../../../generated/prisma/client.js';
import { PaginationMetaDto } from '../../../common/dto/paginated-response.dto.js';
import { toMoney } from '../../../common/utils/money.util.js';

export class ProductCategoryDto {
  id: string;
  name: string;
  slug: string;
}

export class ProductResponseDto {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  inStock: boolean;
  imageUrl: string | null;
  isActive: boolean;
  category: ProductCategoryDto;
  createdAt: Date;
  updatedAt: Date;

  static from(product: Product & { category: Category }): ProductResponseDto {
    return {
      id: product.id,
      name: product.name,
      description: product.description,
      price: toMoney(product.price),
      stock: product.stock,
      inStock: product.stock > 0,
      imageUrl: product.imageUrl,
      isActive: product.isActive,
      category: {
        id: product.category.id,
        name: product.category.name,
        slug: product.category.slug,
      },
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }
}

export class ProductListResponseDto {
  items: ProductResponseDto[];
  meta: PaginationMetaDto;
}
