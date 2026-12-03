import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import type {
  AddCartItemRequest,
  Cart,
  UpdateCartItemRequest,
} from '../../types';
import {
  addToCartOptimistic,
  EMPTY_CART,
  removeFromCartOptimistic,
  setQuantityOptimistic,
} from '../../utils/cart';
import { baseApi } from './baseApi';

const cartQueryApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCart: build.query<Cart, void>({
      query: () => '/cart',
      providesTags: ['Cart'],
    }),
  }),
});

interface CartLifecycleApi {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  dispatch: ThunkDispatch<any, unknown, UnknownAction>;
  queryFulfilled: Promise<{ data: Cart }>;
}

function optimisticCart<Arg>(recipe: (arg: Arg, cart: Cart) => Cart) {
  return async (
    arg: Arg,
    { dispatch, queryFulfilled }: CartLifecycleApi,
  ): Promise<void> => {
    const patch = dispatch(
      cartQueryApi.util.updateQueryData('getCart', undefined, (draft) =>
        recipe(arg, draft ?? EMPTY_CART),
      ),
    );
    try {
      const { data } = await queryFulfilled;
      dispatch(cartQueryApi.util.upsertQueryData('getCart', undefined, data));
    } catch {
      patch.undo();
    }
  };
}

export const cartApi = cartQueryApi.injectEndpoints({
  endpoints: (build) => ({
    addCartItem: build.mutation<Cart, AddCartItemRequest>({
      query: ({ productId, quantity }) => ({
        url: '/cart/items',
        method: 'POST',
        body: { productId, quantity },
      }),
      onQueryStarted: optimisticCart<AddCartItemRequest>(
        ({ productId, quantity, product }, cart) =>
          addToCartOptimistic(cart, productId, quantity, product),
      ),
    }),
    updateCartItem: build.mutation<Cart, UpdateCartItemRequest>({
      query: ({ productId, quantity }) => ({
        url: `/cart/items/${productId}`,
        method: 'PATCH',
        body: { quantity },
      }),
      onQueryStarted: optimisticCart<UpdateCartItemRequest>(
        ({ productId, quantity }, cart) =>
          setQuantityOptimistic(cart, productId, quantity),
      ),
    }),
    removeCartItem: build.mutation<Cart, string>({
      query: (productId) => ({
        url: `/cart/items/${productId}`,
        method: 'DELETE',
      }),
      onQueryStarted: optimisticCart<string>((productId, cart) =>
        removeFromCartOptimistic(cart, productId),
      ),
    }),
    clearCart: build.mutation<Cart, void>({
      query: () => ({ url: '/cart', method: 'DELETE' }),
      onQueryStarted: optimisticCart<void>(() => EMPTY_CART),
    }),
  }),
});

export const {
  useGetCartQuery,
  useAddCartItemMutation,
  useUpdateCartItemMutation,
  useRemoveCartItemMutation,
  useClearCartMutation,
} = cartApi;
