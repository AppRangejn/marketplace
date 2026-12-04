import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service.js';
import type { DbClient } from '../../infrastructure/prisma/prisma.types.js';
import { ProductsRepository } from '../products/products.repository.js';
import { CartRepository } from './cart.repository.js';
import { MAX_CART_ITEM_QUANTITY } from './constants/cart.constants.js';
import {
  CartAdjustmentDto,
  MergeCartDto,
  MergeCartResponseDto,
} from './dto/merge-cart.dto.js';
import { AddCartItemDto } from './dto/add-cart-item.dto.js';
import { CartResponseDto } from './dto/cart-response.dto.js';

@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cart: CartRepository,
    private readonly products: ProductsRepository,
  ) {}

  async getCart(userId: string): Promise<CartResponseDto> {
    return CartResponseDto.from(await this.cart.findByUser(userId));
  }

  async addItem(userId: string, dto: AddCartItemDto): Promise<CartResponseDto> {
    await this.assertAvailable(dto.productId, dto.quantity);
    const cart = await this.cart.getOrCreate(userId);
    await this.prisma.$transaction(async (tx) => {
      const item = await this.cart.addQuantity(
        cart.id,
        dto.productId,
        dto.quantity,
        tx,
      );
      await this.assertAvailable(dto.productId, item.quantity, tx);
    });
    return this.getCart(userId);
  }

  async updateItem(
    userId: string,
    productId: string,
    quantity: number,
  ): Promise<CartResponseDto> {
    const cart = await this.cart.getOrCreate(userId);
    await this.assertAvailable(productId, quantity);

    if (!(await this.cart.setQuantity(cart.id, productId, quantity))) {
      throw new NotFoundException('Product is not in the cart');
    }
    return this.getCart(userId);
  }

  async removeItem(
    userId: string,
    productId: string,
  ): Promise<CartResponseDto> {
    const cart = await this.cart.getOrCreate(userId);
    if (!(await this.cart.removeItem(cart.id, productId))) {
      throw new NotFoundException('Product is not in the cart');
    }
    return this.getCart(userId);
  }

  async merge(
    userId: string,
    dto: MergeCartDto,
  ): Promise<MergeCartResponseDto> {
    const requested = new Map<string, number>();
    for (const { productId, quantity } of dto.items) {
      requested.set(
        productId,
        Math.min(
          (requested.get(productId) ?? 0) + quantity,
          MAX_CART_ITEM_QUANTITY,
        ),
      );
    }
    const adjustments: CartAdjustmentDto[] = [];
    const cart = await this.cart.getOrCreate(userId);

    if (requested.size) {
      await this.prisma.$transaction(async (tx) => {
        const ids = [...requested.keys()];
        const [products, existing] = await Promise.all([
          this.products.findStockByIds(ids, tx),
          this.cart.findQuantities(cart.id, tx),
        ]);
        const stock = new Map(products.map((p) => [p.id, p]));
        const inCart = new Map(existing.map((i) => [i.productId, i.quantity]));

        for (const [productId, wanted] of requested) {
          const product = stock.get(productId);
          if (!product?.isActive || product.stock === 0) {
            adjustments.push({
              productId,
              requested: wanted,
              quantity: inCart.get(productId) ?? 0,
              reason: 'unavailable',
            });
            continue;
          }
          const target = Math.max(inCart.get(productId) ?? 0, wanted);
          const quantity = Math.min(
            target,
            product.stock,
            MAX_CART_ITEM_QUANTITY,
          );
          if (quantity < target) {
            adjustments.push({
              productId,
              requested: target,
              quantity,
              reason: 'limited',
            });
          }
          await this.cart.upsertQuantity(cart.id, productId, quantity, tx);
        }
      });
    }
    return { cart: await this.getCart(userId), adjustments };
  }

  async clear(userId: string): Promise<CartResponseDto> {
    await this.cart.clear(userId);
    return this.getCart(userId);
  }

  private async assertAvailable(
    productId: string,
    requested: number,
    db?: DbClient,
  ): Promise<void> {
    const product = await this.products.findById(productId, db);
    if (!product?.isActive) throw new NotFoundException('Product not found');

    if (requested > MAX_CART_ITEM_QUANTITY) {
      throw new ConflictException(
        `At most ${MAX_CART_ITEM_QUANTITY} units per product`,
      );
    }
    if (requested > product.stock) {
      throw new ConflictException({
        message:
          product.stock === 0 ? 'Product is out of stock' : 'Not enough stock',
        details: { productId, requested, available: product.stock },
      });
    }
  }
}
