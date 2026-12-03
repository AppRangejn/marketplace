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

  getOrCreate(userId: string) {
    return this.prisma.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }

  findItem(cartId: string, productId: string) {
    return this.prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId, productId } },
    });
  }

  addQuantity(cartId: string, productId: string, quantity: number) {
    return this.prisma.cartItem.upsert({
      where: { cartId_productId: { cartId, productId } },
      create: { cartId, productId, quantity },
      update: { quantity: { increment: quantity } },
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

  findItemsForCheckout(userId: string, db: DbClient = this.prisma) {
    return db.cartItem.findMany({
      where: { cart: { userId } },
      select: { productId: true, quantity: true },
    });
  }

  async clear(userId: string, db: DbClient = this.prisma): Promise<void> {
    await db.cartItem.deleteMany({ where: { cart: { userId } } });
  }
}
