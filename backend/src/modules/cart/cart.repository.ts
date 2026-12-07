import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../infrastructure/prisma/prisma.service.js';
import type { DbClient } from '../../infrastructure/prisma/prisma.types.js';

const CART_WITH_ITEMS = {
  items: {
    orderBy: { createdAt: 'asc' },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          imageUrl: true,
          price: true,
          stock: true,
          isActive: true,
        },
      },
    },
  },
} satisfies Prisma.CartInclude;

export type CartWithItems = Prisma.CartGetPayload<{
  include: typeof CART_WITH_ITEMS;
}>;

@Injectable()
export class CartRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUser(userId: string): Promise<CartWithItems | null> {
    return this.prisma.cart.findUnique({
      where: { userId },
      include: CART_WITH_ITEMS,
    });
  }

  async getOrCreate(userId: string) {
    try {
      return await this.prisma.cart.upsert({
        where: { userId },
        create: { userId },
        update: {},
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        return this.prisma.cart.findUniqueOrThrow({ where: { userId } });
      }
      throw err;
    }
  }

  /**
   * Atomic INSERT ... ON CONFLICT: Prisma's upsert on a compound key is
   * SELECT + INSERT, so parallel adds of a new product hit a unique violation.
   */
  async addQuantity(
    cartId: string,
    productId: string,
    quantity: number,
    db: DbClient = this.prisma,
  ): Promise<{ quantity: number }> {
    const now = new Date();
    const [row] = await db.$queryRaw<{ quantity: number }[]>`
      INSERT INTO cart_items (id, cart_id, product_id, quantity, created_at, updated_at)
      VALUES (${randomUUID()}::uuid, ${cartId}::uuid, ${productId}::uuid, ${quantity}, ${now}, ${now})
      ON CONFLICT (cart_id, product_id)
      DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity,
                    updated_at = EXCLUDED.updated_at
      RETURNING quantity`;
    return row;
  }

  async upsertQuantity(
    cartId: string,
    productId: string,
    quantity: number,
    db: DbClient,
  ): Promise<void> {
    const now = new Date();
    await db.$executeRaw`
      INSERT INTO cart_items (id, cart_id, product_id, quantity, created_at, updated_at)
      VALUES (${randomUUID()}::uuid, ${cartId}::uuid, ${productId}::uuid, ${quantity}, ${now}, ${now})
      ON CONFLICT (cart_id, product_id)
      DO UPDATE SET quantity = EXCLUDED.quantity,
                    updated_at = EXCLUDED.updated_at`;
  }

  findQuantities(cartId: string, db: DbClient) {
    return db.cartItem.findMany({
      where: { cartId },
      select: { productId: true, quantity: true },
    });
  }

  async setQuantity(
    cartId: string,
    productId: string,
    quantity: number,
  ): Promise<boolean> {
    const { count } = await this.prisma.cartItem.updateMany({
      where: { cartId, productId },
      data: { quantity },
    });
    return count > 0;
  }

  async removeItem(cartId: string, productId: string): Promise<boolean> {
    const { count } = await this.prisma.cartItem.deleteMany({
      where: { cartId, productId },
    });
    return count > 0;
  }

  /**
   * Locks the user's cart row until the transaction ends: concurrent checkouts
   * of the same cart run one after another, and adding a new product waits (FK lock).
   * Changes to lines already in the cart wait on the row locks of findItemsForCheckout.
   */
  async lockForCheckout(userId: string, tx: DbClient): Promise<void> {
    await tx.$queryRaw`SELECT id FROM carts WHERE user_id = ${userId}::uuid FOR UPDATE`;
  }

  /**
   * FOR UPDATE: a parallel add/set/merge of a line already in the cart waits until
   * checkout commits, then finds the line gone (add re-inserts it, set reports 404)
   * instead of changing a quantity that checkout is about to delete.
   */
  findItemsForCheckout(
    userId: string,
    db: DbClient,
  ): Promise<{ id: string; productId: string; quantity: number }[]> {
    return db.$queryRaw`
      SELECT ci.id, ci.product_id AS "productId", ci.quantity
      FROM cart_items ci
      JOIN carts c ON c.id = ci.cart_id
      WHERE c.user_id = ${userId}::uuid
      FOR UPDATE OF ci`;
  }

  async removeItems(ids: string[], db: DbClient): Promise<void> {
    await db.cartItem.deleteMany({ where: { id: { in: ids } } });
  }

  async clear(userId: string, db: DbClient = this.prisma): Promise<void> {
    await db.cartItem.deleteMany({ where: { cart: { userId } } });
  }
}
