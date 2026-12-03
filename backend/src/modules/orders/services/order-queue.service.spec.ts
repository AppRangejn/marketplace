import { OrderQueueService } from './order-queue.service.js';

function setup(jobs: Record<string, string | undefined>) {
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
    findStaleNewOrderIds: vi.fn().mockResolvedValue(Object.keys(jobs)),
  };
  const service = new OrderQueueService(queue as never, orders as never);
  return { service, queue, removed };
}

describe('OrderQueueService.requeueStale', () => {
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

  it('schedules the periodic sweep on startup', async () => {
    const { service, queue } = setup({});
    await service.onApplicationBootstrap();
    expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
      'stale-orders-sweep',
      { every: 60_000 },
      expect.objectContaining({ name: 'requeue-stale-orders' }),
    );
  });
});
