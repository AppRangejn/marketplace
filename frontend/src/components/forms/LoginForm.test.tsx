import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../utils/test-utils';
import { LoginForm } from './LoginForm';

describe('LoginForm', () => {
  it('shows validation errors and does not submit invalid data', async () => {
    const onSubmit = vi.fn();
    renderWithProviders(<LoginForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Email'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Увійти' }));
    expect(
      await screen.findByText('Введіть коректний email'),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid credentials', async () => {
    const onSubmit = vi.fn();
    renderWithProviders(<LoginForm onSubmit={onSubmit} />);
    await userEvent.type(
      screen.getByLabelText('Email'),
      'olena.koval@gmail.com',
    );
    await userEvent.type(screen.getByLabelText('Пароль'), 'Secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Увійти' }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        { email: 'olena.koval@gmail.com', password: 'Secret123' },
        expect.anything(),
      ),
    );
  });

  it('renders the server error', () => {
    renderWithProviders(
      <LoginForm onSubmit={vi.fn()} serverError="Невірний email або пароль" />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Невірний email або пароль',
    );
  });
});
