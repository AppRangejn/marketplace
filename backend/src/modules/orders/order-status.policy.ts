import { ConflictException, ForbiddenException } from '@nestjs/common';
import { OrderStatus } from '../../generated/prisma/client.js';
import {
  ACTOR_TRANSITIONS,
  ORDER_STATUS_TRANSITIONS,
  StatusActor,
} from './constants/orders.constants.js';

export const OrderStatusPolicy = {
  isValidTransition(from: OrderStatus, to: OrderStatus): boolean {
    return ORDER_STATUS_TRANSITIONS[from].includes(to);
  },

  isAllowedFor(
    actor: StatusActor,
    from: OrderStatus,
    to: OrderStatus,
  ): boolean {
    return ACTOR_TRANSITIONS[actor].some(([f, t]) => f === from && t === to);
  },

  allowedTargets(actor: StatusActor, from: OrderStatus): OrderStatus[] {
    return ACTOR_TRANSITIONS[actor]
      .filter(([f]) => f === from)
      .map(([, t]) => t);
  },

  assertTransition(
    actor: StatusActor,
    from: OrderStatus,
    to: OrderStatus,
  ): void {
    if (!this.isValidTransition(from, to)) {
      throw new ConflictException({
        message: `Cannot change order status from ${from} to ${to}`,
        details: { from, to, allowed: ORDER_STATUS_TRANSITIONS[from] },
      });
    }
    if (!this.isAllowedFor(actor, from, to)) {
      throw new ForbiddenException({
        message: `Status change ${from} → ${to} is not allowed for ${actor}`,
        details: { from, to, allowed: this.allowedTargets(actor, from) },
      });
    }
  },
};
