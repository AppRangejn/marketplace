import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation, type Location } from 'react-router';
import { PageLoader } from '../components/common/PageLoader';
import { ROUTES } from '../constants/routes';
import { useAuth } from '../hooks/useAuth';
import type { Role } from '../types';
import { ForbiddenPage } from '../pages/ForbiddenPage';

export function ProtectedRoute({
  roles,
  children,
}: {
  roles?: Role[];
  children?: ReactNode;
}) {
  const { user, isRestoring } = useAuth();
  const location = useLocation();

  if (isRestoring) return <PageLoader fullScreen />;
  if (!user)
    return <Navigate to={ROUTES.login} replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) return <ForbiddenPage />;
  return children ?? <Outlet />;
}

export interface FromState {
  from?: Location;
}

export function GuestRoute() {
  const { user, isRestoring } = useAuth();
  const location = useLocation();
  if (isRestoring) return <PageLoader fullScreen />;
  if (user) {
    const from = (location.state as FromState | null)?.from;
    const fallback = user.role === 'ADMIN' ? ROUTES.admin : ROUTES.home;
    return (
      <Navigate
        to={from ? `${from.pathname}${from.search}` : fallback}
        replace
      />
    );
  }
  return <Outlet />;
}

export function ShopperRoute() {
  const { user, isRestoring } = useAuth();
  if (isRestoring) return <PageLoader fullScreen />;
  if (user && user.role !== 'CUSTOMER') return <ForbiddenPage />;
  return <Outlet />;
}
