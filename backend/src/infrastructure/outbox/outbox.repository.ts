import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { DbClient } from '../prisma/prisma.types.js';

export interface OutboxRecord {
  id: string;
  type: string;
  payload: Prisma.JsonValue;
}

@Injectable()
export class OutboxRepository {
  constructor(private readonly prisma: PrismaService) {}

  async add(
    db: DbClient,
    type: string,
    payload: Prisma.InputJsonValue,
  ): Promise<void> {
    await db.outboxEvent.create({ data: { type, payload } });
  }

  claimBatch(
    tx: Prisma.TransactionClient,
    limit: number,
  ): Promise<OutboxRecord[]> {
    return tx.$queryRaw<OutboxRecord[]>`
      SELECT id, type, payload
      FROM outbox_events
      WHERE published_at IS NULL
      ORDER BY created_at
      LIMIT ${limit}
      FOR UPDATE SKIP LOCKED`;
  }

  async markPublished(tx: Prisma.TransactionClient, id: string): Promise<void> {
    await tx.outboxEvent.update({
      where: { id },
      data: { publishedAt: new Date(), attempts: { increment: 1 } },
    });
  }

  async markFailed(
    tx: Prisma.TransactionClient,
    id: string,
    error: string,
  ): Promise<void> {
    await tx.outboxEvent.update({
      where: { id },
      data: { attempts: { increment: 1 }, lastError: error.slice(0, 1000) },
    });
  }

  async deletePublishedBefore(date: Date): Promise<number> {
    const { count } = await this.prisma.outboxEvent.deleteMany({
      where: { publishedAt: { lt: date } },
    });
    return count;
  }

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn, { timeout: 15_000 });
  }
}
