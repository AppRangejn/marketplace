import { ConflictException } from '@nestjs/common';
import { OrderStatus } from '../../../generated/prisma/client.js';
import { OrderQueueService } from './order-queue.service.js';

const PAYMENT_TIMEOUT_MS = 30 * 60_000;

function setup(
  jobs: Record<string, string | undefined>,
  { stale = Object.keys(jobs), expired = [] as string[] } = {},
) {
  const removed: string[] = [];
  const queue = {
    add: vi.fn().mockResolvedValue(undefined),
    getJob: vi.fn((id: string) => {
      const state = jobs[id];
      if (!state) return Promise.resolve(undefined);
      return Promise.resolve({
        getState: () => Promise.resolve(state),
        remove: () => {
          removed.push(id);
          return Promise.resolve();
        },
      });
    }),
    upsertJobScheduler: vi.fn().mockResolvedValue(undefined),
  };
  const orders = {
    findStaleNewOrderIds: vi.fn((olderThan: Date) =>
      Promise.resolve(
        Date.now() - olderThan.getTime() >= PAYMENT_TIMEOUT_MS
          ? expired
          : stale,
      ),
    ),
  };
  const status = { change: vi.fn().mockResolvedValue({}) };
  const config = { get: () => ({ timeoutMs: PAYMENT_TIMEOUT_MS }) };
  const service = new OrderQueueService(
    queue as never,
    orders as never,
    status as never,
    config as never,
  );
  return { service, queue, removed, status };
}

describe('OrderQueueService', () => {
  it('re-enqueues stale orders whose job failed, finished or is missing', async () => {
    const { service, queue, removed } = setup({
      failed: 'failed',
      completed: 'completed',
      missing: undefined,
    });

    await expect(service.requeueStale()).resolves.toBe(3);
    expect(removed).toEqual(['failed', 'completed']);
    expect(queue.add).toHaveBeenCalledTimes(3);
    expect(queue.add).toHaveBeenCalledWith(
      'process-order',
      { orderId: 'failed' },
      { jobId: 'failed' },
    );
  });

  it('leaves orders whose job is still waiting, delayed or active', async () => {
    const { service, queue, removed } = setup({
      a: 'waiting',
      b: 'delayed',
      c: 'active',
    });

    await expect(service.requeueStale()).resolves.toBe(0);
    expect(removed).toEqual([]);
    expect(queue.add).not.toHaveBeenCalled();
  });

  it('cancels unpaid orders after the payment timeout and releases stock', async () => {
    const { service, status } = setup(
      { old: 'failed', paying: 'active' },
      { stale: [], expired: ['old', 'paying'] },
    );

    await expect(service.expireUnpaid()).resolves.toBe(1);
    expect(status.change).toHaveBeenCalledTimes(1);
    expect(status.change).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: 'old',
        to: OrderStatus.CANCELLED,
        actor: 'system',
      }),
    );
  });

  it('never expires orders whose payment was not attempted yet (worker was down)', async () => {
    const { service, status } = setup(
      { waiting: 'waiting', delayed: 'delayed', missing: undefined },
      { stale: [], expired: ['waiting', 'delayed', 'missing'] },
    );

    await expect(service.expireUnpaid()).resolves.toBe(0);
    expect(status.change).not.toHaveBeenCalled();
  });

  it('skips orders that changed status while expiring', async () => {
    const { service, status } = setup(
      { old: 'failed' },
      { stale: [], expired: ['old'] },
    );
    status.change.mockRejectedValue(new ConflictException());
    await expect(service.expireUnpaid()).resolves.toBe(0);
  });

  it('propagates enqueue errors only when asked to', async () => {
    const { service, queue } = setup({});
    queue.add.mockRejectedValue(new Error('redis down'));
    await expect(service.enqueueProcessing('o1')).resolves.toBeUndefined();
    await expect(
      service.enqueueProcessing('o1', { throwOnError: true }),
    ).rejects.toThrow('redis down');
  });

  it('schedules the periodic sweep on startup', async () => {
    const { service, queue } = setup({});
    await service.onApplicationBootstrap();
    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      'pending-orders-sweep',
      { every: 60_000 },
      expect.objectContaining({ name: 'sweep-pending-orders' }),
    );
  });
});
