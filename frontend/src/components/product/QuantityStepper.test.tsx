import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '../../utils/test-utils';
import { QuantityStepper } from './QuantityStepper';

describe('QuantityStepper', () => {
  it('increments and decrements within bounds', async () => {
    const onChange = vi.fn();
    const { rerender } = renderWithProviders(
      <QuantityStepper value={1} max={3} onChange={onChange} />,
    );
    expect(screen.getByRole('button', { name: 'Зменшити' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Збільшити' }));
    expect(onChange).toHaveBeenCalledWith(2);

    rerender(<QuantityStepper value={3} max={3} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Збільшити' })).toBeDisabled();
  });

  it('clamps a typed value on blur', async () => {
    const onChange = vi.fn();
    renderWithProviders(
      <QuantityStepper value={2} max={5} onChange={onChange} />,
    );
    const input = screen.getByRole('textbox', { name: 'Кількість' });
    await userEvent.clear(input);
    await userEvent.type(input, '42');
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(5);
    expect(input).toHaveValue('5');
  });
});
