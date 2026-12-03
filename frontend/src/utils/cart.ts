import type { Cart, CartItem, CartProductSnapshot } from '../types';

const round2 = (value: number) => Math.round(value * 100) / 100;

export const EMPTY_CART: Cart = { items: [], totalQuantity: 0, totalAmount: 0 };

export function recalculateCart(items: CartItem[]): Cart {
  const normalized = items.map((item) => ({
    ...item,
    lineTotal: round2(item.price * item.quantity),
    isAvailable: item.isAvailable && item.quantity <= item.stock,
  }));
  return {
    items: normalized,
    totalQuantity: normalized.reduce((sum, i) => sum + i.quantity, 0),
    totalAmount: round2(normalized.reduce((sum, i) => sum + i.lineTotal, 0)),
  };
}

export function addToCartOptimistic(
  cart: Cart,
  productId: string,
  quantity: number,
  product?: CartProductSnapshot,
): Cart {
  const existing = cart.items.find((i) => i.productId === productId);
  if (existing) {
    return recalculateCart(
      cart.items.map((i) =>
        i.productId === productId
          ? { ...i, quantity: i.quantity + quantity }
          : i,
      ),
    );
  }
  if (!product) return cart;
  return recalculateCart([
    ...cart.items,
    { productId, quantity, ...product, isAvailable: true, lineTotal: 0 },
  ]);
}

export function setQuantityOptimistic(
  cart: Cart,
  productId: string,
  quantity: number,
): Cart {
  return recalculateCart(
    cart.items.map((i) => (i.productId === productId ? { ...i, quantity } : i)),
  );
}

export function removeFromCartOptimistic(cart: Cart, productId: string): Cart {
  return recalculateCart(cart.items.filter((i) => i.productId !== productId));
}

export const getCartQuantity = (cart: Cart | undefined, productId: string) =>
  cart?.items.find((i) => i.productId === productId)?.quantity ?? 0;
