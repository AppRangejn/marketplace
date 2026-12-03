import {
  selectCurrentUser,
  selectIsAdmin,
  selectIsAuthenticated,
  selectIsCustomer,
  selectSessionStatus,
} from '../store/slice/auth.slice';
import { useAppSelector } from './store.hooks';

export function useAuth() {
  const user = useAppSelector(selectCurrentUser);
  const status = useAppSelector(selectSessionStatus);
  return {
    user,
    status,
    isAuthenticated: useAppSelector(selectIsAuthenticated),
    isAdmin: useAppSelector(selectIsAdmin),
    isCustomer: useAppSelector(selectIsCustomer),
    isRestoring: status === 'idle' || status === 'restoring',
  };
}
