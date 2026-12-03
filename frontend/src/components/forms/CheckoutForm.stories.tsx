import { Alert } from '@mui/material';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { CheckoutForm } from './CheckoutForm';

const meta = preview.meta({
  title: 'Forms/CheckoutForm',
  component: CheckoutForm,
  args: { onSubmit: fn(), totalAmount: 1598 },
});

export const Empty = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: /підтвердити замовлення/i }),
    );
    await expect(
      await canvas.findByText('Формат: +380XXXXXXXXX'),
    ).toBeInTheDocument();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
});

export const Filled = meta.story({
  args: {
    initialValues: {
      fullName: 'Іван Петренко',
      phone: '+380 50 123 45 67',
      city: 'Київ',
      address: 'вул. Хрещатик, 1, кв. 5',
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: /підтвердити замовлення/i }),
    );
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledOnce());
  },
});

export const StockConflict = meta.story({
  args: {
    alert: (
      <Alert severity="warning">Nova X1 Pro: замовлено 3, доступно 1</Alert>
    ),
  },
});

export const Disabled = meta.story({ args: { disabled: true } });
