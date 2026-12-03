import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { baseApi } from './api/baseApi';
import { errorNotificationMiddleware } from './middleware/error-notification.middleware';
import authSlice from './slice/auth.slice';
import notificationsSlice from './slice/notifications.slice';

const rootReducer = combineReducers({
  [authSlice.reducerPath]: authSlice.reducer,
  [notificationsSlice.reducerPath]: notificationsSlice.reducer,
  [baseApi.reducerPath]: baseApi.reducer,
});

export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) =>
      getDefault().concat(baseApi.middleware, errorNotificationMiddleware),
  });
}

export const store = makeStore();
setupListeners(store.dispatch);

export type RootState = ReturnType<typeof rootReducer>;
export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
