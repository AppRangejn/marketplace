import { useCallback } from 'react';
import { useAddCartItemMutation, useGetCartQuery } from '../store/api/cartApi';
import { MAX_CART_ITEM_QUANTITY } from '../constants/product.constants';
import {
  guestItemAdded,
  MAX_GUEST_CART_LINES,
  selectGuestItems,
  selectGuestQuantity,
} from '../store/slice/guestCart.slice';
import type { Product } from '../types';
import { getCartQuantity } from '../utils/cart';
import { useAppDispatch, useAppSelector } from './store.hooks';
import { useAuth } from './useAuth';
import { useNotify } from './useNotify';

export function useCart() {
  const { isCustomer, isAuthenticated } = useAuth();
  const { data: cart, isLoading } = useGetCartQuery(undefined, {
    skip: !isCustomer,
  });
  const [addItem, { isLoading: isAdding }] = useAddCartItemMutation();
  const notify = useNotify();
  const dispatch = useAppDispatch();
  const guestItems = useAppSelector(selectGuestItems);
  const guestQuantity = useAppSelector(selectGuestQuantity);

  const addToCart = useCallback(
    async (
      product: Pick<Product, 'id' | 'name' | 'price' | 'imageUrl' | 'stock'>,
      quantity = 1,
    ) => {
      if (!isAuthenticated) {
        const existing = guestItems.find((i) => i.productId === product.id);
        const limit = Math.min(product.stock, MAX_CART_ITEM_QUANTITY);
        if (!existing && guestItems.length >= MAX_GUEST_CART_LINES) {
          notify.warning(
            'Кошик заповнений',
            `У кошику може бути не більше ${MAX_GUEST_CART_LINES} різних товарів.`,
          );
          return false;
        }
        if ((existing?.quantity ?? 0) >= limit) {
          notify.info(
            'Більше додати не можна',
            `У кошику вже максимальна кількість: ${limit} шт.`,
          );
          return false;
        }
        dispatch(
          guestItemAdded({
            productId: product.id,
            quantity,
            max: product.stock,
          }),
        );
        notify.success('Додано в кошик', product.name);
        return true;
      }
      const result = await addItem({
        productId: product.id,
        quantity,
        product: {
          name: product.name,
          price: product.price,
          imageUrl: product.imageUrl,
          stock: product.stock,
        },
      });
      if ('error' in result) return false;
      notify.success('Додано в кошик', product.name);
      return true;
    },
    [addItem, dispatch, guestItems, isAuthenticated, notify],
  );

  return {
    cart,
    isLoading,
    isAdding,
    canBuy: isCustomer || !isAuthenticated,
    totalQuantity: isAuthenticated ? (cart?.totalQuantity ?? 0) : guestQuantity,
    quantityOf: (productId: string) =>
      isAuthenticated
        ? getCartQuantity(cart, productId)
        : (guestItems.find((i) => i.productId === productId)?.quantity ?? 0),
    addToCart,
  };
}
