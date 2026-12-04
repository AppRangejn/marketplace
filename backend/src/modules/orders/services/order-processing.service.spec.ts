import { ConflictException } from '@nestjs/common';
import { OrderStatus, Prisma } from '../../../generated/prisma/client.js';
import { OrderProcessingService } from './order-processing.service.js';

function setup(status: OrderStatus | null, charge: { success: boolean }) {
  const orders = {
    findById: vi
      .fn()
      .mockResolvedValue(
        status && { id: 'o1', status, totalAmount: new Prisma.Decimal(10) },
      ),
    updatePayment: vi.fn(),
    markChargeRefunded: vi.fn(),
  };
  const payments = {
    charge: vi
      .fn()
      .mockResolvedValue(
        charge.success
          ? { success: true, providerRef: 'ref' }
          : { success: false, reason: 'declined' },
      ),
  };
  const statusService = { change: vi.fn().mockResolvedValue({}) };
  const service = new OrderProcessingService(
    orders as never,
    payments as never,
    statusService as never,
  );
  return { service, orders, payments, statusService };
}

describe('OrderProcessingService', () => {
  it('moves a paid order NEW → PROCESSING', async () => {
    const ctx = setup(OrderStatus.NEW, { success: true });
    await expect(ctx.service.process('o1')).resolves.toBe('paid');
    expect(ctx.statusService.change).toHaveBeenCalledWith(
      expect.objectContaining({ to: OrderStatus.PROCESSING, actor: 'system' }),
    );
  });

  it('cancels the order when the payment fails', async () => {
    const ctx = setup(OrderStatus.NEW, { success: false });
    await expect(ctx.service.process('o1')).resolves.toBe('payment_failed');
    expect(ctx.statusService.change).toHaveBeenCalledWith(
      expect.objectContaining({ to: OrderStatus.CANCELLED, actor: 'system' }),
    );
  });

  it.each([OrderStatus.PROCESSING, OrderStatus.CANCELLED, null])(
    'is idempotent: skips orders that are not NEW (%s)',
    async (status) => {
      const ctx = setup(status, { success: true });
      await expect(ctx.service.process('o1')).resolves.toBe('skipped');
      expect(ctx.payments.charge).not.toHaveBeenCalled();
    },
  );

  it('skips when the order was cancelled while the payment was running', async () => {
    const ctx = setup(OrderStatus.NEW, { success: true });
    ctx.statusService.change.mockRejectedValue(new ConflictException());
    await expect(ctx.service.process('o1')).resolves.toBe('skipped');
    expect(ctx.orders.markChargeRefunded).toHaveBeenCalledWith('o1', 'ref');
  });
});
