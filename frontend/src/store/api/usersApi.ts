import type { User } from '../../types';
import { baseApi } from './baseApi';

export const usersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getMe: build.query<User, void>({
      query: () => '/users/me',
      providesTags: ['Me'],
    }),
  }),
});

export const { useGetMeQuery } = usersApi;
