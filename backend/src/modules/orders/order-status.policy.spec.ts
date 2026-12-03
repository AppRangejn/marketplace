import { ConflictException, ForbiddenException } from '@nestjs/common';
import { OrderStatus } from '../../generated/prisma/client.js';
import { OrderStatusPolicy } from './order-status.policy.js';

const { NEW, PROCESSING, SHIPPED, COMPLETED, CANCELLED } = OrderStatus;

describe('OrderStatusPolicy', () => {
  it.each([
    [NEW, PROCESSING],
    [NEW, CANCELLED],
    [PROCESSING, SHIPPED],
    [PROCESSING, CANCELLED],
    [SHIPPED, COMPLETED],
  ])('allows %s → %s in the state machine', (from, to) => {
    expect(OrderStatusPolicy.isValidTransition(from, to)).toBe(true);
  });

  it.each([
    [NEW, SHIPPED],
    [SHIPPED, CANCELLED],
    [COMPLETED, CANCELLED],
    [CANCELLED, PROCESSING],
    [PROCESSING, NEW],
  ])('rejects %s → %s with 409', (from, to) => {
    expect(() => OrderStatusPolicy.assertTransition('admin', from, to)).toThrow(
      ConflictException,
    );
  });

  it('reserves NEW → PROCESSING for the payment worker', () => {
    expect(() =>
      OrderStatusPolicy.assertTransition('admin', NEW, PROCESSING),
    ).toThrow(ForbiddenException);
    expect(() =>
      OrderStatusPolicy.assertTransition('system', NEW, PROCESSING),
    ).not.toThrow();
  });

  it('lets a customer only cancel, and only before shipping', () => {
    expect(() =>
      OrderStatusPolicy.assertTransition('customer', NEW, CANCELLED),
    ).not.toThrow();
    expect(() =>
      OrderStatusPolicy.assertTransition('customer', PROCESSING, CANCELLED),
    ).not.toThrow();
    expect(() =>
      OrderStatusPolicy.assertTransition('customer', PROCESSING, SHIPPED),
    ).toThrow(ForbiddenException);
    expect(() =>
      OrderStatusPolicy.assertTransition('customer', SHIPPED, CANCELLED),
    ).toThrow(ConflictException);
  });

  it('lists allowed targets per actor', () => {
    expect(OrderStatusPolicy.allowedTargets('admin', PROCESSING)).toEqual([
      SHIPPED,
      CANCELLED,
    ]);
    expect(OrderStatusPolicy.allowedTargets('customer', SHIPPED)).toEqual([]);
  });
});
