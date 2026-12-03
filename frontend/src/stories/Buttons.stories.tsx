import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import { Button, Stack } from '@mui/material';
import { expect, fn } from 'storybook/test';
import preview from '../../.storybook/preview';

const meta = preview.meta({
  title: 'Design system/Button',
  component: Button,
  args: { children: 'Кнопка', onClick: fn() },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['contained', 'outlined', 'text'],
    },
    color: {
      control: 'select',
      options: ['primary', 'secondary', 'success', 'error', 'inherit'],
    },
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
  },
});

export const Primary = meta.story({
  args: { variant: 'contained', children: 'Зберегти' },
});

export const Buy = meta.story({
  args: {
    variant: 'contained',
    color: 'secondary',
    size: 'large',
    children: 'Купити',
    startIcon: <AddShoppingCartIcon />,
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Купити' }));
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
});

export const Loading = meta.story({
  args: { variant: 'contained', loading: true, children: 'Збереження' },
});

export const Variants = meta.story({
  render: () => (
    <Stack spacing={2}>
      {(['small', 'medium', 'large'] as const).map((size) => (
        <Stack
          key={size}
          direction="row"
          spacing={2}
          sx={{ alignItems: 'center' }}
        >
          <Button size={size} variant="contained">
            Contained
          </Button>
          <Button size={size} variant="contained" color="secondary">
            Купити
          </Button>
          <Button size={size} variant="outlined">
            Outlined
          </Button>
          <Button size={size}>Text</Button>
          <Button size={size} variant="contained" color="error">
            Видалити
          </Button>
          <Button size={size} variant="contained" disabled>
            Disabled
          </Button>
        </Stack>
      ))}
    </Stack>
  ),
});
