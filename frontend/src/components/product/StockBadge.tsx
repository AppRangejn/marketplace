import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import RemoveShoppingCartOutlinedIcon from '@mui/icons-material/RemoveShoppingCartOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { Stack, Typography } from '@mui/material';
import { getStockState } from '../../utils/stock';

const VIEW = {
  in: {
    label: 'Є в наявності',
    color: 'success.main',
    Icon: CheckCircleOutlineIcon,
  },
  low: { label: 'Закінчується', color: 'warning.main', Icon: WarningAmberIcon },
  out: {
    label: 'Немає в наявності',
    color: 'text.disabled',
    Icon: RemoveShoppingCartOutlinedIcon,
  },
};

export function StockBadge({
  stock,
  showCount = false,
}: {
  stock: number;
  showCount?: boolean;
}) {
  const state = getStockState(stock);
  const { label, color, Icon } = VIEW[state];
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color }}>
      <Icon sx={{ fontSize: 16 }} />
      <Typography variant="body2" color="inherit" sx={{ fontWeight: 600 }}>
        {label}
        {showCount && state !== 'out' && ` · ${stock} шт.`}
      </Typography>
    </Stack>
  );
}
