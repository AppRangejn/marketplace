import { useEffect, useMemo } from 'react';
import { useGetProductsQuery } from '../store/api/productsApi';
import {
  guestItemsPruned,
  MAX_GUEST_CART_LINES,
  selectGuestItems,
} from '../store/slice/guestCart.slice';
import type { Cart } from '../types';
import { recalculateCart } from '../utils/cart';
import { useAppDispatch, useAppSelector } from './store.hooks';

export function useGuestCart(enabled = true) {
  const items = useAppSelector(selectGuestItems);
  const dispatch = useAppDispatch();
  const ids = useMemo(
    () =>
      items
        .map((i) => i.productId)
        .sort()
        .join(','),
    [items],
  );
  const skip = !enabled || !ids;
  const { data, isLoading, isFetching, error, refetch } = useGetProductsQuery(
    { ids, page: 1, limit: MAX_GUEST_CART_LINES },
    { skip },
  );

  const products = useMemo(
    () => new Map((data?.items ?? []).map((p) => [p.id, p])),
    [data],
  );

  useEffect(() => {
    if (skip || !data || isFetching) return;
    const missing = items
      .map((i) => i.productId)
      .filter((id) => !products.has(id));
    if (missing.length) dispatch(guestItemsPruned(missing));
  }, [data, dispatch, isFetching, items, products, skip]);

  const cart = useMemo<Cart>(
    () =>
      recalculateCart(
        items.flatMap(({ productId, quantity }) => {
          const p = products.get(productId);
          if (!p) return [];
          return [
            {
              productId,
              quantity,
              name: p.name,
              imageUrl: p.imageUrl,
              price: p.price,
              stock: p.stock,
              isAvailable: p.isActive && p.stock >= quantity,
              lineTotal: 0,
            },
          ];
        }),
      ),
    [items, products],
  );

  return {
    cart,
    isLoading: !skip && isLoading,
    error: skip ? undefined : error,
    refetch,
  };
}
