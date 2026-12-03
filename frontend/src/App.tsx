import { useEffect } from 'react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { Notifier } from './components/common/Notifier';
import { useAppDispatch } from './hooks/store.hooks';
import { AppRouter } from './routes/AppRouter';
import { restoreSession } from './store/slice/auth.slice';

export default function App() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    void dispatch(restoreSession());
  }, [dispatch]);

  return (
    <ErrorBoundary>
      <AppRouter />
      <Notifier />
    </ErrorBoundary>
  );
}
