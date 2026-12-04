import { Injectable } from '@nestjs/common';
import { Category, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/prisma/prisma.service.js';

const WITH_ACTIVE_PRODUCTS_COUNT = {
  _count: { select: { products: { where: { isActive: true } } } },
} satisfies Prisma.CategoryInclude;

export type CategoryDeletion =
  | { deleted: true; removedImageUrls: string[] }
  | { deleted: false; activeCount: number; archivedWithOrders: number };

@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: WITH_ACTIVE_PRODUCTS_COUNT,
    });
  }

  findById(id: string) {
    return this.prisma.category.findUnique({
      where: { id },
      include: WITH_ACTIVE_PRODUCTS_COUNT,
    });
  }

  exists(id: string): Promise<boolean> {
    return this.prisma.category.count({ where: { id } }).then((n) => n > 0);
  }

  create(data: Prisma.CategoryCreateInput): Promise<Category> {
    return this.prisma.category.create({ data });
  }

  update(id: string, data: Prisma.CategoryUpdateInput): Promise<Category> {
    return this.prisma.category.update({ where: { id }, data });
  }

  deleteWithArchivedProducts(id: string): Promise<CategoryDeletion> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM categories WHERE id = ${id}::uuid FOR UPDATE`;
      const products = await tx.product.findMany({
        where: { categoryId: id },
        select: {
          id: true,
          isActive: true,
          imageUrl: true,
          _count: { select: { orderItems: true } },
        },
      });
      const activeCount = products.filter((p) => p.isActive).length;
      const archivedWithOrders = products.filter(
        (p) => !p.isActive && p._count.orderItems > 0,
      ).length;
      if (activeCount || archivedWithOrders) {
        return { deleted: false, activeCount, archivedWithOrders };
      }
      await tx.product.deleteMany({
        where: { categoryId: id, isActive: false, orderItems: { none: {} } },
      });
      await tx.category.delete({ where: { id } });
      return {
        deleted: true,
        removedImageUrls: products
          .map((p) => p.imageUrl)
          .filter((url): url is string => !!url),
      };
    });
  }
}
