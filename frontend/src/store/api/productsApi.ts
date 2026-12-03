import type {
  AdminProductQuery,
  Paginated,
  Product,
  ProductInput,
  ProductQuery,
} from '../../types';
import { cleanParams } from '../../utils/query-params';
import { baseApi } from './baseApi';
import { LIST_ID } from './tags';

const CATALOG_TAGS = [
  { type: 'Product' as const, id: LIST_ID },
  { type: 'AdminProduct' as const, id: LIST_ID },
  { type: 'Category' as const, id: LIST_ID },
];

export const productsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getProducts: build.query<Paginated<Product>, ProductQuery>({
      query: (params) => ({ url: '/products', params: cleanParams(params) }),
      providesTags: (result) => [
        { type: 'Product', id: LIST_ID },
        ...(result?.items ?? []).map((p) => ({
          type: 'Product' as const,
          id: p.id,
        })),
      ],
    }),
    getProduct: build.query<Product, string>({
      query: (id) => `/products/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Product', id }],
    }),

    getAdminProducts: build.query<Paginated<Product>, AdminProductQuery>({
      query: (params) => ({
        url: '/admin/products',
        params: cleanParams(params),
      }),
      providesTags: (result) => [
        { type: 'AdminProduct', id: LIST_ID },
        ...(result?.items ?? []).map((p) => ({
          type: 'AdminProduct' as const,
          id: p.id,
        })),
      ],
    }),
    createProduct: build.mutation<Product, ProductInput>({
      query: (body) => ({ url: '/admin/products', method: 'POST', body }),
      invalidatesTags: CATALOG_TAGS,
    }),
    updateProduct: build.mutation<
      Product,
      { id: string } & Partial<ProductInput>
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/products/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        ...CATALOG_TAGS,
        { type: 'Product', id },
        { type: 'AdminProduct', id },
        'Cart',
      ],
    }),
    archiveProduct: build.mutation<void, string>({
      query: (id) => ({ url: `/admin/products/${id}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, id) => [
        ...CATALOG_TAGS,
        { type: 'Product', id },
        'Cart',
      ],
    }),
    uploadProductImage: build.mutation<Product, { id: string; file: File }>({
      query: ({ id, file }) => {
        const body = new FormData();
        body.append('image', file);
        return { url: `/admin/products/${id}/image`, method: 'POST', body };
      },
      invalidatesTags: (_r, _e, { id }) => [
        ...CATALOG_TAGS,
        { type: 'Product', id },
      ],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetProductQuery,
  useGetAdminProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useArchiveProductMutation,
  useUploadProductImageMutation,
} = productsApi;
