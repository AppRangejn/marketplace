import { useState } from 'react';
import { expect, fn } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { QuantityStepper } from './QuantityStepper';

const meta = preview.meta({
  title: 'Product/QuantityStepper',
  component: QuantityStepper,
  args: { value: 1, max: 5, onChange: fn() },
});

export const Default = meta.story({
  render: (args) => {
    const [value, setValue] = useState(args.value);
    return (
      <QuantityStepper
        {...args}
        value={value}
        onChange={(v) => {
          setValue(v);
          args.onChange(v);
        }}
      />
    );
  },
  play: async ({ args, canvas, userEvent }) => {
    const plus = canvas.getByRole('button', { name: /збільшити/i });
    await userEvent.click(plus);
    await expect(args.onChange).toHaveBeenLastCalledWith(2);
    const input = canvas.getByRole('textbox', { name: 'Кількість' });
    await userEvent.clear(input);
    await userEvent.type(input, '99');
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith(5);
  },
});

export const Small = meta.story({ args: { size: 'small', value: 3 } });

export const AtMaximum = meta.story({ args: { value: 5 } });

export const Disabled = meta.story({ args: { disabled: true } });
