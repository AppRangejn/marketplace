import { Button } from '@mui/material';
import { useState } from 'react';
import { expect, fn, screen } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { ConfirmDialog } from './ConfirmDialog';

const meta = preview.meta({
  title: 'Common/ConfirmDialog',
  component: ConfirmDialog,
  args: {
    open: true,
    title: 'Перемістити товар в архів?',
    description: 'Товар зникне з каталогу. Історія замовлень збережеться.',
    confirmLabel: 'В архів',
    destructive: true,
    onConfirm: fn(),
    onClose: fn(),
  },
});

export const Destructive = meta.story({
  play: async ({ args, userEvent }) => {
    await userEvent.click(
      await screen.findByRole('button', { name: 'В архів' }),
    );
    await expect(args.onConfirm).toHaveBeenCalledOnce();
  },
});

export const Loading = meta.story({ args: { loading: true } });

export const Interactive = meta.story({
  args: { open: false },
  render: (args) => {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="outlined" color="error" onClick={() => setOpen(true)}>
          Очистити кошик
        </Button>
        <ConfirmDialog
          {...args}
          open={open}
          title="Очистити кошик?"
          confirmLabel="Очистити"
          onClose={() => setOpen(false)}
          onConfirm={() => setOpen(false)}
        />
      </>
    );
  },
});
