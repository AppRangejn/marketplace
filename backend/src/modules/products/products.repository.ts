import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/prisma/prisma.service.js';
import type { DbClient } from '../../infrastructure/prisma/prisma.types.js';

const WITH_CATEGORY = { category: true } satisfies Prisma.ProductInclude;

export interface ReservedProduct {
  id: string;
  name: string;
  price: Prisma.Decimal;
  stock: number;
}

@Injectable()
export class ProductsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findPage(
    where: Prisma.ProductWhereInput,
    orderBy: Prisma.ProductOrderByWithRelationInput[],
    skip: number,
    take: number,
  ) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        orderBy,
        skip,
        take,
        include: WITH_CATEGORY,
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string) {
    return this.prisma.product.findUnique({
      where: { id },
      include: WITH_CATEGORY,
    });
  }

  create(data: Prisma.ProductUncheckedCreateInput) {
    return this.prisma.product.create({ data, include: WITH_CATEGORY });
  }

  update(id: string, data: Prisma.ProductUncheckedUpdateInput) {
    return this.prisma.product.update({
      where: { id },
      data,
      include: WITH_CATEGORY,
    });
  }

  async decrementStock(
    db: DbClient,
    id: string,
    quantity: number,
  ): Promise<ReservedProduct | null> {
    const [row] = await db.product.updateManyAndReturn({
      where: { id, isActive: true, stock: { gte: quantity } },
      data: { stock: { decrement: quantity } },
      select: { id: true, name: true, price: true, stock: true },
    });
    return row ?? null;
  }

  async incrementStock(
    db: DbClient,
    id: string,
    quantity: number,
  ): Promise<void> {
    await db.product.update({
      where: { id },
      data: { stock: { increment: quantity } },
    });
  }

  findAvailability(db: DbClient, ids: string[]) {
    return db.product.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, stock: true, isActive: true },
    });
  }
}
