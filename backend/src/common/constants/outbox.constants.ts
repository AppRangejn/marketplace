export const OutboxEventType = {
  ORDER_CREATED: 'order.created',
} as const;

export const OUTBOX_POLL_INTERVAL_MS = 500;
export const OUTBOX_MAX_BACKOFF_MS = 30_000;
export const OUTBOX_BATCH_SIZE = 50;
export const OUTBOX_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
export const OUTBOX_CLEANUP_EVERY_MS = 60 * 60 * 1000;
