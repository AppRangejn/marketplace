import { OrderStatus } from '../../../generated/prisma/client.js';

export type StatusActor = 'customer' | 'admin' | 'system';

export const ORDER_STATUS_TRANSITIONS: Record<
  OrderStatus,
  readonly OrderStatus[]
> = {
  [OrderStatus.NEW]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  [OrderStatus.SHIPPED]: [OrderStatus.COMPLETED],
  [OrderStatus.COMPLETED]: [],
  [OrderStatus.CANCELLED]: [],
};

export const ACTOR_TRANSITIONS: Record<
  StatusActor,
  ReadonlyArray<[OrderStatus, OrderStatus]>
> = {
  system: [
    [OrderStatus.NEW, OrderStatus.PROCESSING],
    [OrderStatus.NEW, OrderStatus.CANCELLED],
  ],
  customer: [
    [OrderStatus.NEW, OrderStatus.CANCELLED],
    [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  ],

  admin: [
    [OrderStatus.NEW, OrderStatus.CANCELLED],
    [OrderStatus.PROCESSING, OrderStatus.SHIPPED],
    [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
    [OrderStatus.SHIPPED, OrderStatus.COMPLETED],
  ],
};

export const RESTOCK_ON_CANCEL_FROM: readonly OrderStatus[] = [
  OrderStatus.NEW,
  OrderStatus.PROCESSING,
];

export const REVENUE_STATUSES: readonly OrderStatus[] = [
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.COMPLETED,
];

export const CHECKOUT_TRANSACTION_TIMEOUT_MS = 10_000;
export const ORDER_PROCESSOR_CONCURRENCY = 5;
export const STALE_NEW_ORDER_AGE_MS = 60_000;
export const STALE_ORDERS_SWEEP_EVERY_MS = 60_000;
export const STALE_ORDERS_SCHEDULER_ID = 'stale-orders-sweep';
