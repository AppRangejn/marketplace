import type { ChipProps } from '@mui/material';
import type { OrderStatus, PaymentStatus } from '../types/order.types';

export const ORDER_STATUSES: OrderStatus[] = [
  'NEW',
  'PROCESSING',
  'SHIPPED',
  'COMPLETED',
  'CANCELLED',
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: 'Новий',
  PROCESSING: 'В обробці',
  SHIPPED: 'Відправлено',
  COMPLETED: 'Виконано',
  CANCELLED: 'Скасовано',
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, ChipProps['color']> = {
  NEW: 'info',
  PROCESSING: 'warning',
  SHIPPED: 'primary',
  COMPLETED: 'success',
  CANCELLED: 'error',
};

export const ORDER_STATUS_HINTS: Record<OrderStatus, string> = {
  NEW: 'Замовлення прийняте, оплата обробляється',
  PROCESSING: 'Оплату підтверджено, готуємо до відправлення',
  SHIPPED: 'Замовлення в дорозі',
  COMPLETED: 'Замовлення отримане',
  CANCELLED: 'Замовлення скасоване',
};

export const ORDER_FLOW: OrderStatus[] = [
  'NEW',
  'PROCESSING',
  'SHIPPED',
  'COMPLETED',
];

export const ADMIN_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  NEW: ['CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

export const CUSTOMER_CANCELLABLE: OrderStatus[] = ['NEW', 'PROCESSING'];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Очікує',
  SUCCEEDED: 'Оплачено',
  FAILED: 'Неуспішна',
  REFUNDED: 'Повернено',
};

export const PAYMENT_STATUS_COLORS: Record<PaymentStatus, ChipProps['color']> =
  {
    PENDING: 'default',
    SUCCEEDED: 'success',
    FAILED: 'error',
    REFUNDED: 'warning',
  };

export const NEW_ORDER_POLLING_MS = 2000;
