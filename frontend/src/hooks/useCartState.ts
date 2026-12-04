import { useCallback, useEffect } from 'react';
import { guestCartMergeRequested } from '../store/middleware/guest-cart.middleware';
import {
  useClearCartMutation,
  useGetCartQuery,
  useRemoveCartItemMutation,
  useUpdateCartItemMutation,
} from '../store/api/cartApi';
import {
  guestCartCleared,
  guestItemRemoved,
  guestQuantitySet,
  selectGuestItems,
  selectIsMergingGuestCart,
} from '../store/slice/guestCart.slice';
import { useAuth } from './useAuth';
import { useGuestCart } from './useGuestCart';
import { useAppDispatch, useAppSelector } from './store.hooks';

export function useCartState() {
  const { isAuthenticated } = useAuth();
  const isGuest = !isAuthenticated;
  const server = useGetCartQuery(undefined, { skip: isGuest });
  const guest = useGuestCart(isGuest);
  const [updateItem] = useUpdateCartItemMutation();
  const [removeItem] = useRemoveCartItemMutation();
  const [clearCart, { isLoading: isClearing }] = useClearCartMutation();
  const dispatch = useAppDispatch();
  const merging = useAppSelector(selectIsMergingGuestCart);
  const hasPendingGuestItems = useAppSelector(selectGuestItems).length > 0;

  useEffect(() => {
    if (!isGuest && hasPendingGuestItems) dispatch(guestCartMergeRequested());
  }, [dispatch, hasPendingGuestItems, isGuest]);

  const setQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (isGuest) dispatch(guestQuantitySet({ productId, quantity }));
      else void updateItem({ productId, quantity });
    },
    [dispatch, isGuest, updateItem],
  );

  const remove = useCallback(
    async (productId: string) => {
      if (isGuest) {
        dispatch(guestItemRemoved(productId));
        return true;
      }
      return !('error' in (await removeItem(productId)));
    },
    [dispatch, isGuest, removeItem],
  );

  const clear = useCallback(async () => {
    if (isGuest) {
      dispatch(guestCartCleared());
      return true;
    }
    return !('error' in (await clearCart()));
  }, [clearCart, dispatch, isGuest]);

  const source = isGuest ? guest : server;
  return {
    isGuest,
    cart: isGuest ? guest.cart : server.data,
    isLoading: source.isLoading || merging,
    error: source.error,
    refetch: () => void source.refetch(),
    isClearing,
    setQuantity,
    remove,
    clear,
  };
}
