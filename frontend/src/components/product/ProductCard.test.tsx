import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Product } from '../../types';
import { renderWithProviders } from '../../utils/test-utils';
import { ProductCard } from './ProductCard';

const product: Product = {
  id: 'p1',
  name: 'Wireless Mouse',
  description: 'Silent clicks',
  price: 24.99,
  stock: 10,
  inStock: true,
  imageUrl: null,
  isActive: true,
  category: { id: 'c1', name: 'Accessories', slug: 'accessories' },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('ProductCard', () => {
  it('shows the product and links to its page', () => {
    renderWithProviders(<ProductCard product={product} />);
    expect(
      screen.getAllByRole('link', { name: /wireless mouse/i })[0],
    ).toHaveAttribute('href', '/products/p1');
    expect(screen.getByText(/24,99/)).toBeInTheDocument();
  });

  it('calls onAddToCart with the product', async () => {
    const onAddToCart = vi.fn();
    renderWithProviders(
      <ProductCard product={product} onAddToCart={onAddToCart} />,
    );
    await userEvent.click(screen.getByRole('button', { name: /купити/i }));
    expect(onAddToCart).toHaveBeenCalledWith(product);
  });

  it('cannot be bought when out of stock or for admins', () => {
    const { unmount } = renderWithProviders(
      <ProductCard product={{ ...product, stock: 0, inStock: false }} />,
    );
    expect(screen.getByText('Немає в наявності')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /купити/i })).toBeDisabled();
    unmount();
    renderWithProviders(<ProductCard product={product} canBuy={false} />);
    expect(
      screen.queryByRole('button', { name: /купити/i }),
    ).not.toBeInTheDocument();
  });

  it('offers to go to the cart when the product is already there', () => {
    renderWithProviders(<ProductCard product={product} inCartQuantity={2} />);
    expect(screen.getByRole('link', { name: /у кошику/i })).toHaveAttribute(
      'href',
      '/cart',
    );
  });
});
