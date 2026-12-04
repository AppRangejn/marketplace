import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { PageLoader } from '../components/common/PageLoader';
import { AccountLayout } from '../components/layout/AccountLayout';
import { ShopLayout } from '../components/layout/ShopLayout';
import { ROUTES } from '../constants/routes';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { RouteErrorPage } from '../pages/RouteErrorPage';
import { AccountOrderDetailsPage } from '../pages/account/AccountOrderDetailsPage';
import { AccountOrdersPage } from '../pages/account/AccountOrdersPage';
import { AddressesPage } from '../pages/account/AddressesPage';
import { ProfilePage } from '../pages/account/ProfilePage';
import { CartPage } from '../pages/shop/CartPage';
import { CatalogPage } from '../pages/shop/CatalogPage';
import { CheckoutPage } from '../pages/shop/CheckoutPage';
import { HomePage } from '../pages/shop/HomePage';
import { ProductPage } from '../pages/shop/ProductPage';
import { GuestRoute, ProtectedRoute, ShopperRoute } from './guards';

const AdminLayout = lazy(() =>
  import('../components/layout/AdminLayout').then((m) => ({
    default: m.AdminLayout,
  })),
);
const DashboardPage = lazy(() => import('../pages/admin/DashboardPage'));
const AdminProductsPage = lazy(
  () => import('../pages/admin/AdminProductsPage'),
);
const AdminCategoriesPage = lazy(
  () => import('../pages/admin/AdminCategoriesPage'),
);
const AdminOrdersPage = lazy(() => import('../pages/admin/AdminOrdersPage'));

const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <ShopLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: ROUTES.catalog, element: <CatalogPage /> },
          { path: ROUTES.product(), element: <ProductPage /> },
          {
            element: <GuestRoute />,
            children: [
              { path: ROUTES.login, element: <LoginPage /> },
              { path: ROUTES.register, element: <RegisterPage /> },
            ],
          },
          {
            element: <ShopperRoute />,
            children: [{ path: ROUTES.cart, element: <CartPage /> }],
          },
          {
            element: <ProtectedRoute roles={['CUSTOMER']} />,
            children: [
              { path: ROUTES.checkout, element: <CheckoutPage /> },
              {
                element: <AccountLayout />,
                children: [
                  { path: ROUTES.account, element: <ProfilePage /> },
                  {
                    path: ROUTES.accountOrders,
                    element: <AccountOrdersPage />,
                  },
                  {
                    path: ROUTES.accountAddresses,
                    element: <AddressesPage />,
                  },
                  {
                    path: ROUTES.accountOrder(),
                    element: <AccountOrderDetailsPage />,
                  },
                ],
              },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        path: ROUTES.admin,
        element: (
          <ProtectedRoute roles={['ADMIN']}>
            <Suspense fallback={<PageLoader fullScreen />}>
              <AdminLayout />
            </Suspense>
          </ProtectedRoute>
        ),
        children: [
          { index: true, element: <DashboardPage /> },
          { path: ROUTES.adminProducts, element: <AdminProductsPage /> },
          { path: ROUTES.adminCategories, element: <AdminCategoriesPage /> },
          { path: ROUTES.adminOrders, element: <AdminOrdersPage /> },
        ],
      },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
