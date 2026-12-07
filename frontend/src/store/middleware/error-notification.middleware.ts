import { isRejectedWithValue, type Middleware } from '@reduxjs/toolkit';
import {
  getErrorMessage,
  getErrorStatus,
  getErrorTitle,
  type RequestError,
} from '../../utils/errors';
import { notify } from '../slice/notifications.slice';

const INLINE_ERROR_ENDPOINTS = new Set([
  'login',
  'register',
  'logout',
  'checkout',
  'createAddress',
  'updateAddress',
  // guest-cart.middleware retries and shows its own message
  'mergeCart',
]);

export const errorNotificationMiddleware: Middleware =
  (api) => (next) => (action) => {
    if (isRejectedWithValue(action)) {
      const meta = action.meta as {
        arg?: { type?: string; endpointName?: string };
      };
      const error = action.payload as RequestError;
      const isMutation = meta.arg?.type === 'mutation';
      const endpoint = meta.arg?.endpointName ?? '';

      if (
        isMutation &&
        !INLINE_ERROR_ENDPOINTS.has(endpoint) &&
        getErrorStatus(error) !== 401
      ) {
        api.dispatch(
          notify({
            severity: 'error',
            title: getErrorTitle(error),
            message: getErrorMessage(error),
          }),
        );
      }
    }
    return next(action);
  };
