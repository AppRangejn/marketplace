import { ConflictException, Injectable, Logger } from '@nestjs/common';
import {
  OrderStatus,
  PaymentStatus,
} from '../../../generated/prisma/client.js';
import { OrdersRepository } from '../orders.repository.js';
import { MockPaymentGateway } from './mock-payment.gateway.js';
import { OrderStatusService } from './order-status.service.js';

export type ProcessingOutcome = 'paid' | 'payment_failed' | 'skipped';

@Injectable()
export class OrderProcessingService {
  private readonly logger = new Logger(OrderProcessingService.name);

  constructor(
    private readonly orders: OrdersRepository,
    private readonly payments: MockPaymentGateway,
    private readonly status: OrderStatusService,
  ) {}

  async process(orderId: string): Promise<ProcessingOutcome> {
    const order = await this.orders.findById(orderId);
    if (order?.status !== OrderStatus.NEW) {
      this.logger.log({
        event: 'order.processing_skipped',
        orderId,
        status: order?.status,
      });
      return 'skipped';
    }

    const result = await this.payments.charge({
      orderId,
      amount: order.totalAmount.toString(),
    });

    try {
      if (result.success) {
        await this.status.change({
          orderId,
          to: OrderStatus.PROCESSING,
          actor: 'system',
          changedById: null,
          reason: 'Оплату підтверджено',
          inTransaction: async (tx) => {
            await this.orders.updatePayment(tx, orderId, {
              status: PaymentStatus.SUCCEEDED,
              providerRef: result.providerRef,
            });
          },
        });
        this.logger.log(
          { event: 'payment.succeeded', orderId },
          'Payment succeeded',
        );
        return 'paid';
      }

      await this.status.change({
        orderId,
        to: OrderStatus.CANCELLED,
        actor: 'system',
        changedById: null,
        reason: `Оплата не пройшла: ${result.reason}`,
      });
      this.logger.warn(
        { event: 'payment.failed', orderId, reason: result.reason },
        'Payment failed',
      );
      return 'payment_failed';
    } catch (err) {
      if (err instanceof ConflictException) {
        if (
          result.success &&
          (await this.orders.markChargeRefunded(orderId, result.providerRef))
        ) {
          this.logger.warn(
            {
              event: 'payment.refunded',
              orderId,
              providerRef: result.providerRef,
            },
            'Order cancelled during payment — charge refunded',
          );
        }
        return 'skipped';
      }
      throw err;
    }
  }
}
