import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { env } from '../../config/env';
import {
  credentialsReceived,
  loggedOut,
  type AuthState,
} from '../slice/auth.slice';
import { notify } from '../slice/notifications.slice';
import { refreshAccessToken } from './session';
import { TAG_TYPES } from './tags';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: env.apiUrl,
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as { auth: AuthState }).auth.accessToken;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

const NO_REAUTH_ENDPOINTS = new Set(['login', 'register', 'logout']);

const SERIAL_ENDPOINTS = new Set([
  'getCart',
  'addCartItem',
  'updateCartItem',
  'removeCartItem',
  'clearCart',
  'mergeCart',
]);
let serialQueue: Promise<unknown> = Promise.resolve();

const serializedBaseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = (args, api, extraOptions) => {
  if (!SERIAL_ENDPOINTS.has(api.endpoint)) {
    return baseQueryWithReauth(args, api, extraOptions);
  }
  const run = serialQueue.then(() =>
    baseQueryWithReauth(args, api, extraOptions),
  );
  serialQueue = run.catch(() => undefined);
  return run;
};

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);
  const hadToken = !!(api.getState() as { auth: AuthState }).auth.accessToken;

  if (
    result.error?.status === 401 &&
    hadToken &&
    !NO_REAUTH_ENDPOINTS.has(api.endpoint)
  ) {
    const session = await refreshAccessToken();
    if (session) {
      api.dispatch(credentialsReceived(session));
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      api.dispatch(loggedOut());
      api.dispatch(baseApi.util.resetApiState());
      api.dispatch(
        notify({
          severity: 'warning',
          title: 'Сесія завершилась',
          message: 'Увійдіть знову, щоб продовжити.',
        }),
      );
    }
  }
  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: serializedBaseQuery,
  tagTypes: TAG_TYPES,
  endpoints: () => ({}),
});
