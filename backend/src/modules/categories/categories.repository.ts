import { Injectable } from '@nestjs/common';
import { Category, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/prisma/prisma.service.js';

const WITH_ACTIVE_PRODUCTS_COUNT = {
  _count: { select: { products: { where: { isActive: true } } } },
} satisfies Prisma.CategoryInclude;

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

  delete(id: string): Promise<Category> {
    return this.prisma.category.delete({ where: { id } });
  }

  countProducts(id: string): Promise<number> {
    return this.prisma.product.count({ where: { categoryId: id } });
  }
}
