import { createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import { cartApi } from '../api/cartApi';
import {
  credentialsReceived,
  restoreSession,
  type AuthState,
} from '../slice/auth.slice';
import {
  GUEST_CART_STORAGE_KEY,
  guestCartCleared,
  guestItemAdded,
  guestItemRemoved,
  guestItemsPruned,
  guestMergeFinished,
  guestMergeStarted,
  guestQuantitySet,
  type GuestCartState,
} from '../slice/guestCart.slice';
import { notify } from '../slice/notifications.slice';
import { getErrorStatus } from '../../utils/errors';

interface State {
  auth: AuthState;
  guestCart: GuestCartState;
}

export const guestCartListener = createListenerMiddleware();

guestCartListener.startListening({
  matcher: isAnyOf(
    guestItemAdded,
    guestQuantitySet,
    guestItemRemoved,
    guestItemsPruned,
    guestCartCleared,
  ),
  effect: (_action, api) => {
    const { guestCart } = api.getState() as State;
    try {
      if (guestCart.items.length) {
        localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(guestCart));
      } else {
        localStorage.removeItem(GUEST_CART_STORAGE_KEY);
      }
    } catch {
      return;
    }
  },
});

guestCartListener.startListening({
  matcher: isAnyOf(credentialsReceived, restoreSession.fulfilled),
  effect: async (_action, api) => {
    const { auth, guestCart } = api.getState() as State;
    if (auth.user?.role !== 'CUSTOMER' || !guestCart.items.length) return;

    api.unsubscribe();
    api.dispatch(guestMergeStarted());
    try {
      const result = await api.dispatch(
        cartApi.endpoints.mergeCart.initiate(guestCart.items),
      );
      if ('error' in result) {
        const status = getErrorStatus(result.error);
        if (status === 400 || status === 404) api.dispatch(guestCartCleared());
        return;
      }
      api.dispatch(guestCartCleared());
      if (result.data.adjustments.length) {
        api.dispatch(
          notify({
            severity: 'warning',
            title: 'Кошик оновлено',
            message:
              'Деяких товарів із кошика вже немає в потрібній кількості — ми скоригували кількість.',
          }),
        );
      }
    } finally {
      api.dispatch(guestMergeFinished());
      api.subscribe();
    }
  },
});
