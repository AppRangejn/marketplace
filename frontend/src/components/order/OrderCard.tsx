import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import {
  Card,
  CardActionArea,
  CardContent,
  Stack,
  Typography,
} from '@mui/material';
import { ROUTES } from '../../constants/routes';
import type { Order } from '../../types';
import { formatDateTime, formatItemsCount, shortId } from '../../utils/format';
import { Price } from '../common/Price';
import { OrderStatusChip } from './OrderStatusChip';

export function OrderCard({ order }: { order: Order }) {
  const quantity = order.items.reduce((sum, i) => sum + i.quantity, 0);
  return (
    <Card>
      <CardActionArea href={ROUTES.accountOrder(order.id)}>
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{
              justifyContent: 'space-between',
              alignItems: { sm: 'center' },
            }}
          >
            <Stack spacing={0.75} sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography sx={{ fontWeight: 700 }}>
                  № {shortId(order.id)}
                </Typography>
                <OrderStatusChip status={order.status} />
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {formatDateTime(order.createdAt)} · {formatItemsCount(quantity)}
              </Typography>
              <Typography variant="body2" noWrap>
                {order.items.map((i) => i.productName).join(', ')}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Price value={order.totalAmount} />
              <ChevronRightIcon color="action" />
            </Stack>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
