import type { Category, CategoryInput } from '../../types';
import { baseApi } from './baseApi';
import { LIST_ID } from './tags';

export const categoriesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCategories: build.query<Category[], void>({
      query: () => '/categories',
      providesTags: (result) => [
        { type: 'Category', id: LIST_ID },
        ...(result ?? []).map((c) => ({ type: 'Category' as const, id: c.id })),
      ],
    }),

    createCategory: build.mutation<Category, CategoryInput>({
      query: (body) => ({ url: '/admin/categories', method: 'POST', body }),
      invalidatesTags: [{ type: 'Category', id: LIST_ID }],
    }),
    updateCategory: build.mutation<
      Category,
      { id: string } & Partial<CategoryInput>
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/categories/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Category', id },
        { type: 'Category', id: LIST_ID },
        'Product',
        'AdminProduct',
      ],
    }),
    deleteCategory: build.mutation<void, string>({
      query: (id) => ({ url: `/admin/categories/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Category', id: LIST_ID }],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} = categoriesApi;
