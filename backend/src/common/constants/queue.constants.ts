export const ORDERS_QUEUE = 'orders';

export const OrderJob = {
  PROCESS: 'process-order',
  REQUEUE_STALE: 'requeue-stale-orders',
} as const;
