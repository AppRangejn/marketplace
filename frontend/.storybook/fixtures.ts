import type {
  CartItem,
  Category,
  DailySales,
  Order,
  Product,
} from '../src/types';

const daysAgo = (n: number) =>
  new Date(Date.now() - n * 86_400_000).toISOString();

export const categoriesFixture: Category[] = [
  {
    id: 'c1',
    name: 'Smartphones',
    slug: 'smartphones',
    description: null,
    productsCount: 5,
  },
  {
    id: 'c2',
    name: 'Laptops',
    slug: 'laptops',
    description: null,
    productsCount: 4,
  },
  {
    id: 'c3',
    name: 'Headphones',
    slug: 'headphones',
    description: null,
    productsCount: 4,
  },
];

export const productFixture: Product = {
  id: '7f1c2a8e-0000-4000-8000-000000000001',
  name: 'Nova X1 Pro 256GB',
  description:
    'Флагманський смартфон з OLED-екраном 6.7", потрійною камерою та швидкою зарядкою 65 Вт.',
  price: 799,
  stock: 12,
  inStock: true,
  imageUrl: null,
  isActive: true,
  category: { id: 'c1', name: 'Smartphones', slug: 'smartphones' },
  createdAt: daysAgo(40),
  updatedAt: daysAgo(1),
};

export const cartItemFixture: CartItem = {
  productId: productFixture.id,
  name: productFixture.name,
  imageUrl: null,
  price: productFixture.price,
  quantity: 2,
  stock: productFixture.stock,
  isAvailable: true,
  lineTotal: productFixture.price * 2,
};

export const orderFixture: Order = {
  id: 'a1b2c3d4-0000-4000-8000-000000000001',
  status: 'SHIPPED',
  totalAmount: 1598,
  shippingAddress: 'Іван Петренко, +380501234567, Київ, вул. Хрещатик 1',
  comment: null,
  items: [
    {
      productId: productFixture.id,
      productName: productFixture.name,
      unitPrice: 799,
      quantity: 2,
      lineTotal: 1598,
    },
  ],
  payment: {
    status: 'SUCCEEDED',
    amount: 1598,
    providerRef: 'pay_7c1e93',
    failureReason: null,
  },
  statusHistory: [
    {
      fromStatus: null,
      toStatus: 'NEW',
      reason: null,
      changedBy: { id: 'u1', email: 'olena.koval@gmail.com' },
      createdAt: daysAgo(3),
    },
    {
      fromStatus: 'NEW',
      toStatus: 'PROCESSING',
      reason: 'Payment succeeded',
      changedBy: null,
      createdAt: daysAgo(3),
    },
    {
      fromStatus: 'PROCESSING',
      toStatus: 'SHIPPED',
      reason: 'ТТН 2045 0000 1234',
      changedBy: { id: 'a1', email: 'manager@minimarket.ua' },
      createdAt: daysAgo(1),
    },
  ],
  customer: { id: 'u1', email: 'olena.koval@gmail.com', name: 'Олена Коваль' },
  createdAt: daysAgo(3),
  updatedAt: daysAgo(1),
};

export const salesFixture: DailySales[] = Array.from({ length: 14 }, (_, i) => {
  const date = new Date(Date.now() - (13 - i) * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const orders = (i * 7) % 5;
  return { date, orders, revenue: orders * (350 + ((i * 131) % 400)) };
});
