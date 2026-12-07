import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/prisma/prisma.service.js';
import { FULL_TEXT_MAX_MATCHES } from './constants/products.constants.js';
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

  findById(id: string, db: DbClient = this.prisma) {
    return db.product.findUnique({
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

  async updateIfStock(
    id: string,
    expectedStock: number,
    data: Prisma.ProductUncheckedUpdateInput,
  ) {
    try {
      return await this.prisma.product.update({
        where: { id, stock: expectedStock },
        data,
        include: WITH_CATEGORY,
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2025'
      ) {
        return null;
      }
      throw err;
    }
  }

  findStockByIds(ids: string[], db: DbClient = this.prisma) {
    return db.product.findMany({
      where: { id: { in: ids } },
      select: { id: true, stock: true, isActive: true },
    });
  }

  async findIdsByFullText(
    tsQuery: string,
    isActive?: boolean,
  ): Promise<string[]> {
    const activeFilter =
      isActive === undefined
        ? Prisma.empty
        : Prisma.sql`AND is_active = ${isActive}`;
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id
      FROM products
      WHERE search_vector @@ to_tsquery('simple', ${tsQuery})
        ${activeFilter}
      ORDER BY ts_rank(search_vector, to_tsquery('simple', ${tsQuery})) DESC
      LIMIT ${FULL_TEXT_MAX_MATCHES}`;
    return rows.map((r) => r.id);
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

  /** Returns the stock after the increment. */
  async incrementStock(
    db: DbClient,
    id: string,
    quantity: number,
  ): Promise<number> {
    const { stock } = await db.product.update({
      where: { id },
      data: { stock: { increment: quantity } },
      select: { stock: true },
    });
    return stock;
  }

  findAvailability(db: DbClient, ids: string[]) {
    return db.product.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, stock: true, isActive: true },
    });
  }
}
