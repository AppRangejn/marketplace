import { Category } from '../../../generated/prisma/client.js';

export class CategoryResponseDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  productsCount?: number;

  static from(
    category: Category & { _count?: { products: number } },
  ): CategoryResponseDto {
    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      ...(category._count && { productsCount: category._count.products }),
    };
  }
}
