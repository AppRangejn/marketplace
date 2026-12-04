export const ROUTES = {
  home: '/',
  catalog: '/catalog',
  product: (id = ':id') => `/products/${id}`,
  cart: '/cart',
  checkout: '/checkout',
  login: '/login',
  register: '/register',
  account: '/account',
  accountOrders: '/account/orders',
  accountAddresses: '/account/addresses',
  accountOrder: (id = ':id') => `/account/orders/${id}`,
  admin: '/admin',
  adminProducts: '/admin/products',
  adminCategories: '/admin/categories',
  adminOrders: '/admin/orders',
} as const;

export const catalogUrl = (categoryId?: string) =>
  categoryId ? `${ROUTES.catalog}?categoryId=${categoryId}` : ROUTES.catalog;
