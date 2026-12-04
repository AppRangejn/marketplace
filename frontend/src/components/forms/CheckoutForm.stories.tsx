import { Alert } from '@mui/material';
import { expect, fn, waitFor, within } from 'storybook/test';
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

const SAVED = [
  {
    id: 'a1',
    label: 'Дім',
    recipientName: 'Іван Петренко',
    phone: '+380501234567',
    city: 'Київ',
    addressLine: 'вул. Хрещатик, 1, кв. 5',
    postalCode: null,
    isDefault: true,
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'a2',
    label: 'Робота',
    recipientName: 'Іван Петренко',
    phone: '+380501234567',
    city: 'Львів',
    addressLine: 'пл. Ринок, 10',
    postalCode: null,
    isDefault: false,
    createdAt: '2026-12-02T10:00:00.000Z',
  },
];

export const SavedAddresses = meta.story({
  args: {
    addresses: SAVED,
    initialValues: {
      fullName: 'Іван Петренко',
      phone: '+380501234567',
      city: 'Київ',
      address: 'вул. Хрещатик, 1, кв. 5',
    },
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('combobox', { name: /збережена адреса/i }),
    );
    await userEvent.click(
      await within(document.body).findByRole('option', { name: /Робота/ }),
    );
    await expect(canvas.getByLabelText('Місто')).toHaveValue('Львів');
    await expect(
      canvas.queryByLabelText(/зберегти адресу/i),
    ).not.toBeInTheDocument();
    await userEvent.type(canvas.getByLabelText('Місто'), 'ів');
    await expect(canvas.getByLabelText(/зберегти адресу/i)).toBeInTheDocument();
  },
});
