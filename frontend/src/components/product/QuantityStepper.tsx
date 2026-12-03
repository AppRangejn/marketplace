import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { IconButton, InputBase, Stack } from '@mui/material';
import { useState } from 'react';

export interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  size?: 'small' | 'medium';
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  disabled,
  size = 'medium',
}: QuantityStepperProps) {
  const [draft, setDraft] = useState(String(value));
  const [syncedValue, setSyncedValue] = useState(value);
  if (syncedValue !== value) {
    setSyncedValue(value);
    setDraft(String(value));
  }

  const clamp = (n: number) => Math.min(Math.max(n, min), Math.max(max, min));
  const commit = (n: number) => {
    const next = clamp(Number.isFinite(n) ? Math.round(n) : value);
    setDraft(String(next));
    if (next !== value) onChange(next);
  };

  const height = size === 'small' ? 32 : 40;
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: 'center',
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        height,
        width: 'fit-content',
        bgcolor: 'background.paper',
      }}
    >
      <IconButton
        size="small"
        aria-label="Зменшити"
        onClick={() => commit(value - 1)}
        disabled={disabled || value <= min}
      >
        <RemoveIcon fontSize="small" />
      </IconButton>
      <InputBase
        value={draft}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
        onBlur={() => commit(Number(draft))}
        onKeyDown={(e) => e.key === 'Enter' && commit(Number(draft))}
        inputProps={{
          'aria-label': 'Кількість',
          inputMode: 'numeric',
          style: { textAlign: 'center', padding: 0 },
        }}
        sx={{ width: 40, fontWeight: 600 }}
      />
      <IconButton
        size="small"
        aria-label="Збільшити"
        onClick={() => commit(value + 1)}
        disabled={disabled || value >= max}
      >
        <AddIcon fontSize="small" />
      </IconButton>
    </Stack>
  );
}
