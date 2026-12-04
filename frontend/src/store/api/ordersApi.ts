import type {
  AdminOrderQuery,
  CheckoutRequest,
  Order,
  OrderQuery,
  Paginated,
  UpdateOrderStatusRequest,
} from '../../types';
import { cleanParams } from '../../utils/query-params';
import { baseApi } from './baseApi';
import { LIST_ID } from './tags';

export const ordersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    checkout: build.mutation<Order, CheckoutRequest>({
      query: ({ idempotencyKey, ...body }) => ({
        url: '/orders',
        method: 'POST',
        body,
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
      invalidatesTags: ['Cart', 'Product', { type: 'Order', id: LIST_ID }],
    }),
    getMyOrders: build.query<Paginated<Order>, OrderQuery>({
      query: (params) => ({ url: '/orders', params: cleanParams(params) }),
      providesTags: (result) => [
        { type: 'Order', id: LIST_ID },
        ...(result?.items ?? []).map((o) => ({
          type: 'Order' as const,
          id: o.id,
        })),
      ],
    }),
    getMyOrder: build.query<Order, string>({
      query: (id) => `/orders/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Order', id }],
    }),
    cancelMyOrder: build.mutation<Order, { id: string; reason?: string }>({
      query: ({ id, reason }) => ({
        url: `/orders/${id}/cancel`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Order', id },
        { type: 'Order', id: LIST_ID },
        'Product',
      ],
    }),

    getAdminOrders: build.query<Paginated<Order>, AdminOrderQuery>({
      query: (params) => ({
        url: '/admin/orders',
        params: cleanParams(params),
      }),
      providesTags: (result) => [
        { type: 'AdminOrder', id: LIST_ID },
        ...(result?.items ?? []).map((o) => ({
          type: 'AdminOrder' as const,
          id: o.id,
        })),
      ],
    }),
    getAdminOrder: build.query<Order, string>({
      query: (id) => `/admin/orders/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'AdminOrder', id }],
    }),
    updateOrderStatus: build.mutation<Order, UpdateOrderStatusRequest>({
      query: ({ id, ...body }) => ({
        url: `/admin/orders/${id}/status`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'AdminOrder', id },
        { type: 'AdminOrder', id: LIST_ID },
        'Analytics',
        'Product',
      ],
    }),
  }),
});

export const {
  useCheckoutMutation,
  useGetMyOrdersQuery,
  useGetMyOrderQuery,
  useCancelMyOrderMutation,
  useGetAdminOrdersQuery,
  useGetAdminOrderQuery,
  useUpdateOrderStatusMutation,
} = ordersApi;
