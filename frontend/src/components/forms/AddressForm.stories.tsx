import { Button } from '@mui/material';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { AddressForm } from './AddressForm';

const meta = preview.meta({
  title: 'Forms/AddressForm',
  component: AddressForm,
  args: { formId: 'address-form', onSubmit: fn() },
  decorators: [
    (Story) => (
      <>
        <Story />
        <Button type="submit" form="address-form" variant="contained">
          Зберегти
        </Button>
      </>
    ),
  ],
});

export const Empty = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Зберегти' }));
    await expect(
      await canvas.findByText('Формат: +380XXXXXXXXX'),
    ).toBeInTheDocument();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
});

export const Filled = meta.story({
  args: {
    initialValues: {
      label: 'Дім',
      fullName: 'Іван Петренко',
      phone: '+380501234567',
      city: 'Київ',
      address: 'вул. Хрещатик, 1',
      isDefault: true,
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Зберегти' }));
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledOnce());
  },
});
