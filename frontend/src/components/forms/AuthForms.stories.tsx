import { Box } from '@mui/material';
import { expect, fn, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

const meta = preview.meta({
  title: 'Forms/Auth',
  component: LoginForm,
  args: { onSubmit: fn() },
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 400 }}>
        <Story />
      </Box>
    ),
  ],
});

export const Login = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Увійти' }));
    await expect(await canvas.findAllByText(/обов.язкове/i)).not.toHaveLength(
      0,
    );
    await expect(args.onSubmit).not.toHaveBeenCalled();

    await userEvent.type(canvas.getByLabelText('Email'), 'buyer@mail.com');
    await userEvent.type(canvas.getByLabelText('Пароль'), 'Secret123');
    await userEvent.click(canvas.getByRole('button', { name: 'Увійти' }));
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith(
        { email: 'buyer@mail.com', password: 'Secret123' },
        expect.anything(),
      ),
    );
  },
});

export const LoginWithServerError = meta.story({
  args: { serverError: 'Невірний email або пароль' },
});

export const Register = meta.story({
  render: () => <RegisterForm onSubmit={fn()} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'not-an-email');
    await userEvent.type(canvas.getByLabelText('Пароль'), 'short');
    await userEvent.type(canvas.getByLabelText('Повторіть пароль'), 'other');
    await userEvent.click(
      canvas.getByRole('button', { name: 'Зареєструватися' }),
    );
    await expect(
      await canvas.findByText(/email/i, { selector: 'p' }),
    ).toBeInTheDocument();
  },
});
