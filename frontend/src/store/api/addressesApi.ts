import type { Address, AddressInput } from '../../types';
import { baseApi } from './baseApi';

export const addressesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAddresses: build.query<Address[], void>({
      query: () => '/users/me/addresses',
      providesTags: ['Address'],
    }),
    createAddress: build.mutation<Address, AddressInput>({
      query: (body) => ({ url: '/users/me/addresses', method: 'POST', body }),
      invalidatesTags: ['Address'],
    }),
    updateAddress: build.mutation<
      Address,
      { id: string } & Partial<AddressInput>
    >({
      query: ({ id, ...body }) => ({
        url: `/users/me/addresses/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Address'],
    }),
    deleteAddress: build.mutation<void, string>({
      query: (id) => ({ url: `/users/me/addresses/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Address'],
    }),
  }),
});

export const {
  useGetAddressesQuery,
  useCreateAddressMutation,
  useUpdateAddressMutation,
  useDeleteAddressMutation,
} = addressesApi;
