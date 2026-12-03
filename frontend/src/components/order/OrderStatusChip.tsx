import { Chip, type ChipProps } from '@mui/material';
import {
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_COLORS,
  PAYMENT_STATUS_LABELS,
} from '../../constants/order.constants';
import type { OrderStatus, PaymentStatus } from '../../types';

export function OrderStatusChip({
  status,
  size = 'small',
}: {
  status: OrderStatus;
  size?: ChipProps['size'];
}) {
  return (
    <Chip
      label={ORDER_STATUS_LABELS[status]}
      color={ORDER_STATUS_COLORS[status]}
      size={size}
    />
  );
}

export function PaymentStatusChip({ status }: { status: PaymentStatus }) {
  return (
    <Chip
      label={PAYMENT_STATUS_LABELS[status]}
      color={PAYMENT_STATUS_COLORS[status]}
      size="small"
      variant="outlined"
    />
  );
}
