export const ORDERS_QUEUE = 'orders';

export const OrderJob = {
  PROCESS: 'process-order',
  SWEEP_PENDING: 'sweep-pending-orders',
} as const;
