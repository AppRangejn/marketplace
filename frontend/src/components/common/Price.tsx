import { Typography, type TypographyProps } from '@mui/material';
import { formatPrice } from '../../utils/format';

interface PriceProps {
  value: number;
  size?: 'small' | 'medium' | 'large';
  color?: TypographyProps['color'];
}

const FONT_SIZE = {
  small: '0.9375rem',
  medium: '1.25rem',
  large: '1.875rem',
} as const;

export function Price({
  value,
  size = 'medium',
  color = 'text.primary',
}: PriceProps) {
  return (
    <Typography
      component="span"
      color={color}
      noWrap
      sx={{ fontSize: FONT_SIZE[size], fontWeight: 700, lineHeight: 1.2 }}
    >
      {formatPrice(value)}
    </Typography>
  );
}
