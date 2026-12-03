import { Divider, Paper, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { formatItemsCount, formatPrice } from '../../utils/format';
import { Price } from '../common/Price';

interface CartSummaryProps {
  totalQuantity: number;
  totalAmount: number;
  action?: ReactNode;
  children?: ReactNode;
}

export function CartSummary({
  totalQuantity,
  totalAmount,
  action,
  children,
}: CartSummaryProps) {
  return (
    <Paper
      variant="outlined"
      sx={{ p: 2.5, position: { md: 'sticky' }, top: { md: 80 } }}
    >
      <Typography variant="h5" sx={{ mb: 2 }}>
        Разом
      </Typography>
      {children}
      <Stack spacing={1}>
        <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
          <Typography color="text.secondary">
            {formatItemsCount(totalQuantity)}
          </Typography>
          <Typography>{formatPrice(totalAmount)}</Typography>
        </Stack>
        <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
          <Typography color="text.secondary">Доставка</Typography>
          <Typography>За тарифами перевізника</Typography>
        </Stack>
      </Stack>
      <Divider sx={{ my: 2 }} />
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}
      >
        <Typography sx={{ fontWeight: 600 }}>До сплати</Typography>
        <Price value={totalAmount} size="medium" />
      </Stack>
      {action}
    </Paper>
  );
}
