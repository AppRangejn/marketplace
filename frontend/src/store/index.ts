import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { baseApi } from './api/baseApi';
import { errorNotificationMiddleware } from './middleware/error-notification.middleware';
import { guestCartListener } from './middleware/guest-cart.middleware';
import authSlice from './slice/auth.slice';
import guestCartSlice, {
  GUEST_CART_STORAGE_KEY,
  guestCartReplaced,
  loadGuestCart,
  parseGuestCart,
} from './slice/guestCart.slice';
import notificationsSlice from './slice/notifications.slice';

const rootReducer = combineReducers({
  [authSlice.reducerPath]: authSlice.reducer,
  [notificationsSlice.reducerPath]: notificationsSlice.reducer,
  [guestCartSlice.reducerPath]: guestCartSlice.reducer,
  [baseApi.reducerPath]: baseApi.reducer,
});

export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) =>
      getDefault()
        .prepend(guestCartListener.middleware)
        .concat(baseApi.middleware, errorNotificationMiddleware),
  });
}

export const store = makeStore({ guestCart: loadGuestCart() });
setupListeners(store.dispatch);

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === GUEST_CART_STORAGE_KEY) {
      store.dispatch(guestCartReplaced(parseGuestCart(event.newValue)));
    }
  });
}

export type RootState = ReturnType<typeof rootReducer>;
export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
