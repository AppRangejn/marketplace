import { useMemo } from 'react';
import {
  notify,
  type NotificationSeverity,
} from '../store/slice/notifications.slice';
import {
  getErrorMessage,
  getErrorTitle,
  type RequestError,
} from '../utils/errors';
import { useAppDispatch } from './store.hooks';

export function useNotify() {
  const dispatch = useAppDispatch();
  return useMemo(() => {
    const show =
      (severity: NotificationSeverity) =>
      (title: string, message = '') =>
        dispatch(notify({ severity, title, message }));
    return {
      success: show('success'),
      info: show('info'),
      warning: show('warning'),
      error: show('error'),
      fromError: (error: RequestError) =>
        dispatch(
          notify({
            severity: 'error',
            title: getErrorTitle(error),
            message: getErrorMessage(error),
          }),
        ),
    };
  }, [dispatch]);
}
