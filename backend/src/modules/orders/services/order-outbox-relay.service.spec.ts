import { OrderOutboxRelayService } from './order-outbox-relay.service.js';

function setup(events: Array<{ id: string; type: string; payload: unknown }>) {
  const published: string[] = [];
  const failed: string[] = [];
  const outbox = {
    transaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn('tx')),
    claimBatch: vi.fn().mockResolvedValue(events),
    markPublished: vi.fn((_tx: unknown, id: string) => {
      published.push(id);
      return Promise.resolve();
    }),
    markFailed: vi.fn((_tx: unknown, id: string) => {
      failed.push(id);
      return Promise.resolve();
    }),
  };
  const queue = { enqueueProcessing: vi.fn().mockResolvedValue(undefined) };
  const relay = new OrderOutboxRelayService(outbox as never, queue as never);
  return { relay, queue, published, failed };
}

describe('OrderOutboxRelayService', () => {
  it('publishes order.created events to the queue and marks them published', async () => {
    const { relay, queue, published } = setup([
      { id: 'e1', type: 'order.created', payload: { orderId: 'o1' } },
      { id: 'e2', type: 'order.created', payload: { orderId: 'o2' } },
    ]);

    await expect(relay.relayOnce()).resolves.toEqual({
      claimed: 2,
      published: 2,
      failed: false,
    });
    expect(queue.enqueueProcessing).toHaveBeenCalledWith('o1', {
      throwOnError: true,
    });
    expect(published).toEqual(['e1', 'e2']);
  });

  it('keeps the event unpublished and stops the batch when the queue is down', async () => {
    const { relay, queue, published, failed } = setup([
      { id: 'e1', type: 'order.created', payload: { orderId: 'o1' } },
      { id: 'e2', type: 'order.created', payload: { orderId: 'o2' } },
    ]);
    queue.enqueueProcessing.mockRejectedValueOnce(new Error('redis down'));

    await expect(relay.relayOnce()).resolves.toMatchObject({ failed: true });
    expect(failed).toEqual(['e1']);
    expect(published).toEqual([]);
    expect(queue.enqueueProcessing).toHaveBeenCalledTimes(1);
  });

  it('backs off after a failed publish instead of spinning on a full batch', () => {
    const { relay } = setup([]);
    const full = { claimed: 50, published: 0, failed: true };
    const delays = [1, 2, 3, 4, 5, 6, 7].map(() => relay.nextDelay(full));
    expect(delays[0]).toBeGreaterThan(0);
    expect(delays).toEqual([...delays].sort((a, b) => a - b));
    expect(Math.max(...delays)).toBe(30_000);
    expect(relay.nextDelay({ claimed: 50, published: 50, failed: false })).toBe(
      0,
    );
    expect(relay.nextDelay({ claimed: 3, published: 3, failed: false })).toBe(
      500,
    );
  });
});
