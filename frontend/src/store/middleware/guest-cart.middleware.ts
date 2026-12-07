import {
  createAction,
  createListenerMiddleware,
  isAnyOf,
} from '@reduxjs/toolkit';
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

export const guestCartMergeRequested = createAction('guestCart/mergeRequested');

export const MERGE_RETRY_DELAYS_MS = [1000, 3000];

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
  matcher: isAnyOf(
    credentialsReceived,
    restoreSession.fulfilled,
    guestCartMergeRequested,
  ),
  effect: async (_action, api) => {
    const { auth, guestCart } = api.getState() as State;
    if (auth.user?.role !== 'CUSTOMER' || !guestCart.items.length) return;

    api.unsubscribe();
    api.dispatch(guestMergeStarted());
    try {
      let result = await api.dispatch(
        cartApi.endpoints.mergeCart.initiate(guestCart.items),
      );
      for (const delay of MERGE_RETRY_DELAYS_MS) {
        if (!('error' in result) || getErrorStatus(result.error) === 400) {
          break;
        }
        await api.delay(delay);
        result = await api.dispatch(
          cartApi.endpoints.mergeCart.initiate(guestCart.items),
        );
      }
      if ('error' in result) {
        if (getErrorStatus(result.error) === 400) {
          // retrying cannot help, and the cart was already sanitized on load
          api.dispatch(guestCartCleared());
          api.dispatch(
            notify({
              severity: 'warning',
              title: 'Не вдалося перенести кошик',
              message:
                'Товари, додані до входу, не вдалося перенести. Додайте їх до кошика ще раз.',
            }),
          );
          return;
        }
        api.dispatch(
          notify({
            severity: 'warning',
            title: 'Не вдалося перенести кошик',
            message:
              'Товари, додані до входу, збережені. Ми спробуємо ще раз, коли ви відкриєте кошик.',
          }),
        );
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
