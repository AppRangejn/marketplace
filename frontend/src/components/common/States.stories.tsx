import { Button } from '@mui/material';
import { expect, fn } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
import { PageLoader } from './PageLoader';

const meta = preview.meta({
  title: 'Common/States',
  component: EmptyState,
  args: {
    title: 'Кошик порожній',
    description: 'Додайте товари з каталогу — вони зʼявляться тут.',
  },
});

export const Empty = meta.story({
  args: { action: <Button variant="contained">До каталогу</Button> },
});

export const ServerError = meta.story({
  render: () => (
    <ErrorState error={{ status: 500, data: null }} onRetry={fn()} />
  ),
});

export const NetworkError = meta.story({
  render: () => {
    const retry = fn();
    return (
      <ErrorState
        error={{ status: 'FETCH_ERROR', error: 'Failed to fetch' }}
        onRetry={retry}
      />
    );
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Немає з'єднання")).toBeInTheDocument();
  },
});

export const Loading = meta.story({ render: () => <PageLoader /> });
