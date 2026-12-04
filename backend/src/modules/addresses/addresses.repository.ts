import { Injectable } from '@nestjs/common';
import { Address, Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/prisma/prisma.service.js';
import type { DbClient } from '../../infrastructure/prisma/prisma.types.js';

@Injectable()
export class AddressesRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(fn);
  }

  findAll(userId: string): Promise<Address[]> {
    return this.prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
  }

  findOne(
    userId: string,
    id: string,
    db: DbClient = this.prisma,
  ): Promise<Address | null> {
    return db.address.findFirst({ where: { id, userId } });
  }

  count(userId: string, db: DbClient): Promise<number> {
    return db.address.count({ where: { userId } });
  }

  async lockUser(userId: string, db: DbClient): Promise<void> {
    await db.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
  }

  async unsetDefault(
    userId: string,
    db: DbClient,
    exceptId?: string,
  ): Promise<void> {
    await db.address.updateMany({
      where: {
        userId,
        isDefault: true,
        ...(exceptId && { NOT: { id: exceptId } }),
      },
      data: { isDefault: false },
    });
  }

  create(
    userId: string,
    data: Omit<Prisma.AddressUncheckedCreateInput, 'userId'>,
    db: DbClient,
  ): Promise<Address> {
    return db.address.create({ data: { ...data, userId } });
  }

  update(
    id: string,
    data: Prisma.AddressUpdateInput,
    db: DbClient,
  ): Promise<Address> {
    return db.address.update({ where: { id }, data });
  }

  delete(id: string, db: DbClient): Promise<Address> {
    return db.address.delete({ where: { id } });
  }

  findOldest(userId: string, db: DbClient): Promise<Address | null> {
    return db.address.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
  }
}
