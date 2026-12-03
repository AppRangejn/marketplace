import type { Cart } from '../types';
import {
  addToCartOptimistic,
  EMPTY_CART,
  getCartQuantity,
  removeFromCartOptimistic,
  setQuantityOptimistic,
} from './cart';

const snapshot = { name: 'Mouse', price: 24.99, imageUrl: null, stock: 3 };

const cartWithMouse = (quantity = 1): Cart =>
  addToCartOptimistic(EMPTY_CART, 'p1', quantity, snapshot);

describe('optimistic cart helpers', () => {
  it('adds a new line from the product snapshot and recalculates totals', () => {
    const cart = cartWithMouse(2);
    expect(cart.items).toHaveLength(1);
    expect(cart).toMatchObject({ totalQuantity: 2, totalAmount: 49.98 });
    expect(cart.items[0]).toMatchObject({
      productId: 'p1',
      lineTotal: 49.98,
      isAvailable: true,
    });
  });

  it('increments an existing line instead of duplicating it', () => {
    const cart = addToCartOptimistic(cartWithMouse(1), 'p1', 1);
    expect(cart.items).toHaveLength(1);
    expect(getCartQuantity(cart, 'p1')).toBe(2);
  });

  it('leaves the cart untouched when the product is unknown (server response fills it in)', () => {
    expect(addToCartOptimistic(EMPTY_CART, 'p2', 1)).toBe(EMPTY_CART);
  });

  it('marks a line unavailable when the quantity exceeds stock', () => {
    const cart = setQuantityOptimistic(cartWithMouse(), 'p1', 5);
    expect(cart.items[0].isAvailable).toBe(false);
    expect(cart.totalAmount).toBe(124.95);
  });

  it('removes a line and avoids floating point drift in totals', () => {
    let cart = addToCartOptimistic(cartWithMouse(), 'p2', 3, {
      ...snapshot,
      price: 0.1,
      stock: 10,
    });
    expect(cart.totalAmount).toBe(25.29);
    cart = removeFromCartOptimistic(cart, 'p1');
    expect(cart).toMatchObject({ totalQuantity: 3, totalAmount: 0.3 });
    expect(getCartQuantity(cart, 'p1')).toBe(0);
  });

  it('getCartQuantity works without a cart (guest)', () => {
    expect(getCartQuantity(undefined, 'p1')).toBe(0);
  });
});
