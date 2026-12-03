import { Prisma } from '../../../generated/prisma/client.js';
import { toMoney } from '../../../common/utils/money.util.js';
import type { CartWithItems } from '../cart.repository.js';

export class CartItemResponseDto {
  productId: string;
  name: string;
  imageUrl: string | null;
  price: number;
  quantity: number;
  stock: number;
  isAvailable: boolean;
  lineTotal: number;
}

export class CartResponseDto {
  items: CartItemResponseDto[];
  totalQuantity: number;
  totalAmount: number;

  static from(cart: CartWithItems | null): CartResponseDto {
    const items = (cart?.items ?? []).map(({ product, quantity }) => ({
      productId: product.id,
      name: product.name,
      imageUrl: product.imageUrl,
      price: toMoney(product.price),
      quantity,
      stock: product.stock,
      isAvailable: product.isActive && product.stock >= quantity,
      lineTotal: toMoney(new Prisma.Decimal(product.price).mul(quantity)),
    }));
    return {
      items,
      totalQuantity: items.reduce((sum, i) => sum + i.quantity, 0),
      totalAmount: toMoney(
        items.reduce((sum, i) => sum.add(i.lineTotal), new Prisma.Decimal(0)),
      ),
    };
  }
}
