import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// Root RTK Query API; feature endpoints are added via baseApi.injectEndpoints()
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_URL ?? '/api',
  }),
  endpoints: () => ({}),
});
