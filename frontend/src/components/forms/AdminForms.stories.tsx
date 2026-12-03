import { Box, Button, Paper } from '@mui/material';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import {
  categoriesFixture,
  productFixture,
} from '../../../.storybook/fixtures';
import { CategoryForm } from './CategoryForm';
import { OrderStatusForm } from './OrderStatusForm';
import { ProductForm } from './ProductForm';

const meta = preview.meta({
  title: 'Forms/Admin',
  component: ProductForm,
  args: { formId: 'story-form', categories: categoriesFixture, onSubmit: fn() },
  decorators: [
    (Story) => (
      <Paper variant="outlined" sx={{ p: 3, maxWidth: 900 }}>
        <Story />
        <Box sx={{ mt: 2, textAlign: 'right' }}>
          <Button type="submit" form="story-form" variant="contained">
            Зберегти
          </Button>
        </Box>
      </Paper>
    ),
  ],
});

export const NewProduct = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Зберегти' }));
    await expect(
      await canvas.findByText('Оберіть категорію'),
    ).toBeInTheDocument();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
});

export const EditProduct = meta.story({
  args: {
    initialValues: {
      name: productFixture.name,
      description: productFixture.description,
      price: productFixture.price,
      stock: productFixture.stock,
      categoryId: productFixture.category.id,
      imageUrl: 'https://picsum.photos/seed/nova/600/600',
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Зберегти' }));
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledOnce());
  },
});

export const Category = meta.story({
  render: (args) => <CategoryForm formId={args.formId} onSubmit={fn()} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText(/slug/i), 'Bad Slug!');
    await userEvent.click(canvas.getByRole('button', { name: 'Зберегти' }));
    await expect(
      await canvas.findByText(/малі латинські літери/i),
    ).toBeInTheDocument();
  },
});

export const OrderStatus = meta.story({
  render: () => (
    <OrderStatusForm
      allowedStatuses={['SHIPPED', 'CANCELLED']}
      onSubmit={fn()}
    />
  ),
});
