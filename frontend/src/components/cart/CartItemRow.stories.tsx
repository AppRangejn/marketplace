import { Paper } from '@mui/material';
import { expect, fn } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { cartItemFixture } from '../../../.storybook/fixtures';
import { CartItemRow } from './CartItemRow';
import { CartSummary } from './CartSummary';

const meta = preview.meta({
  title: 'Cart/CartItemRow',
  component: CartItemRow,
  args: { item: cartItemFixture, onQuantityChange: fn(), onRemove: fn() },
  decorators: [
    (Story) => (
      <Paper variant="outlined" sx={{ maxWidth: 760 }}>
        <Story />
      </Paper>
    ),
  ],
});

export const Default = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /збільшити/i }));
    await expect(args.onQuantityChange).toHaveBeenCalledWith(
      cartItemFixture.productId,
      3,
    );
    await userEvent.click(canvas.getByRole('button', { name: /видалити/i }));
    await expect(args.onRemove).toHaveBeenCalledWith(cartItemFixture.productId);
  },
});

export const NotEnoughStock = meta.story({
  args: {
    item: {
      ...cartItemFixture,
      quantity: 5,
      stock: 2,
      isAvailable: false,
      lineTotal: 3995,
    },
  },
});

export const Summary = meta.story({
  render: () => <CartSummary totalQuantity={2} totalAmount={1598} />,
});
