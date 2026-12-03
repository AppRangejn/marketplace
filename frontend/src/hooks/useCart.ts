import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ROUTES } from '../constants/routes';
import { useAddCartItemMutation, useGetCartQuery } from '../store/api/cartApi';
import type { Product } from '../types';
import { getCartQuantity } from '../utils/cart';
import { useAuth } from './useAuth';
import { useNotify } from './useNotify';

export function useCart() {
  const { isCustomer, isAuthenticated } = useAuth();
  const { data: cart, isLoading } = useGetCartQuery(undefined, {
    skip: !isCustomer,
  });
  const [addItem, { isLoading: isAdding }] = useAddCartItemMutation();
  const notify = useNotify();
  const navigate = useNavigate();
  const location = useLocation();

  const addToCart = useCallback(
    async (
      product: Pick<Product, 'id' | 'name' | 'price' | 'imageUrl' | 'stock'>,
      quantity = 1,
    ) => {
      if (!isAuthenticated) {
        notify.info(
          'Увійдіть, щоб купувати',
          'Після входу ви повернетесь на цю сторінку.',
        );
        navigate(ROUTES.login, { state: { from: location } });
        return false;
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
    [addItem, isAuthenticated, location, navigate, notify],
  );

  return {
    cart,
    isLoading,
    isAdding,
    canBuy: isCustomer || !isAuthenticated,
    totalQuantity: cart?.totalQuantity ?? 0,
    quantityOf: (productId: string) => getCartQuantity(cart, productId),
    addToCart,
  };
}
