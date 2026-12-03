import { Stack } from '@mui/material';
import preview from '../../../.storybook/preview';
import { ORDER_STATUSES } from '../../constants/order.constants';
import type { PaymentStatus } from '../../types';
import { OrderStatusChip, PaymentStatusChip } from './OrderStatusChip';

const meta = preview.meta({
  title: 'Order/StatusChip',
  component: OrderStatusChip,
  args: { status: 'NEW' },
  argTypes: { status: { control: 'select', options: ORDER_STATUSES } },
});

export const Playground = meta.story({});

export const AllOrderStatuses = meta.story({
  render: () => (
    <Stack direction="row" spacing={1}>
      {ORDER_STATUSES.map((s) => (
        <OrderStatusChip key={s} status={s} />
      ))}
    </Stack>
  ),
});

export const PaymentStatuses = meta.story({
  render: () => (
    <Stack direction="row" spacing={1}>
      {(
        ['PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'] satisfies PaymentStatus[]
      ).map((s) => (
        <PaymentStatusChip key={s} status={s} />
      ))}
    </Stack>
  ),
});
