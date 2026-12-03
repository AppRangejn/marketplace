import type {
  DateRangeQuery,
  SalesByDay,
  SalesSummary,
  TopProduct,
} from '../../types';
import { cleanParams } from '../../utils/query-params';
import { baseApi } from './baseApi';

export const analyticsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getSalesSummary: build.query<SalesSummary, DateRangeQuery>({
      query: (params) => ({
        url: '/admin/analytics/summary',
        params: cleanParams(params),
      }),
      providesTags: ['Analytics'],
    }),
    getSalesByDay: build.query<SalesByDay, DateRangeQuery>({
      query: (params) => ({
        url: '/admin/analytics/sales-by-day',
        params: cleanParams(params),
      }),
      providesTags: ['Analytics'],
    }),
    getTopProducts: build.query<
      TopProduct[],
      DateRangeQuery & { limit?: number }
    >({
      query: (params) => ({
        url: '/admin/analytics/top-products',
        params: cleanParams(params),
      }),
      providesTags: ['Analytics'],
    }),
    exportSalesCsv: build.mutation<string, DateRangeQuery>({
      query: (params) => ({
        url: '/admin/analytics/export',
        params: cleanParams(params),
        responseHandler: 'text',
      }),
    }),
  }),
});

export const {
  useGetSalesSummaryQuery,
  useGetSalesByDayQuery,
  useGetTopProductsQuery,
  useExportSalesCsvMutation,
} = analyticsApi;
