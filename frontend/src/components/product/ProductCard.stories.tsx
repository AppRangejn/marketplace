import { Box } from '@mui/material';
import { expect, fn } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { productFixture } from '../../../.storybook/fixtures';
import { ProductCard } from './ProductCard';
import { ProductCardSkeleton } from './ProductCardSkeleton';

const meta = preview.meta({
  title: 'Product/ProductCard',
  component: ProductCard,
  args: { product: productFixture, onAddToCart: fn() },
  decorators: [
    (Story) => (
      <Box sx={{ width: 260 }}>
        <Story />
      </Box>
    ),
  ],
});

export const Default = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /купити/i }));
    await expect(args.onAddToCart).toHaveBeenCalledWith(args.product);
  },
});

export const NewArrival = meta.story({
  args: { product: { ...productFixture, createdAt: new Date().toISOString() } },
});

export const LowStock = meta.story({
  args: { product: { ...productFixture, stock: 2 } },
});

export const OutOfStock = meta.story({
  args: { product: { ...productFixture, stock: 0, inStock: false } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: /купити/i }),
    ).toBeDisabled();
  },
});

export const InCart = meta.story({ args: { inCartQuantity: 2 } });

export const Adding = meta.story({ args: { adding: true } });

export const AdminView = meta.story({ args: { canBuy: false } });

export const Skeleton = meta.story({ render: () => <ProductCardSkeleton /> });
