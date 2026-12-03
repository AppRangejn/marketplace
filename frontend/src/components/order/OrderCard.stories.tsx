import preview from '../../../.storybook/preview';
import { orderFixture } from '../../../.storybook/fixtures';
import { OrderCard } from './OrderCard';
import { OrderProgress } from './OrderProgress';

const meta = preview.meta({
  title: 'Order/OrderCard',
  component: OrderCard,
  args: { order: orderFixture },
});

export const Shipped = meta.story({});

export const Cancelled = meta.story({
  args: { order: { ...orderFixture, status: 'CANCELLED' } },
});

export const Progress = meta.story({
  render: () => <OrderProgress status="PROCESSING" />,
});

export const ProgressCancelled = meta.story({
  render: () => (
    <OrderProgress status="CANCELLED" cancelReason="Оплата не пройшла" />
  ),
});
