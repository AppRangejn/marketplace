import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ProductsRepository } from '../products/products.repository.js';
import { CartRepository } from './cart.repository.js';
import { MAX_CART_ITEM_QUANTITY } from './constants/cart.constants.js';
import { AddCartItemDto } from './dto/add-cart-item.dto.js';
import { CartResponseDto } from './dto/cart-response.dto.js';

@Injectable()
export class CartService {
  constructor(
    private readonly cart: CartRepository,
    private readonly products: ProductsRepository,
  ) {}

  async getCart(userId: string): Promise<CartResponseDto> {
    return CartResponseDto.from(await this.cart.findByUser(userId));
  }

  async addItem(userId: string, dto: AddCartItemDto): Promise<CartResponseDto> {
    const cart = await this.cart.getOrCreate(userId);
    const existing = await this.cart.findItem(cart.id, dto.productId);
    await this.assertAvailable(
      dto.productId,
      (existing?.quantity ?? 0) + dto.quantity,
    );

    await this.cart.addQuantity(cart.id, dto.productId, dto.quantity);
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

  async clear(userId: string): Promise<CartResponseDto> {
    await this.cart.clear(userId);
    return this.getCart(userId);
  }

  private async assertAvailable(
    productId: string,
    requested: number,
  ): Promise<void> {
    const product = await this.products.findById(productId);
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
