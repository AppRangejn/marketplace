import { Box, Stack, Typography } from '@mui/material';
import { ORDER_STATUS_LABELS } from '../../constants/order.constants';
import type { OrderStatusHistoryEntry } from '../../types';
import { formatDateTime } from '../../utils/format';
import { OrderStatusChip } from './OrderStatusChip';

export function OrderHistoryTimeline({
  history,
  showActor = false,
}: {
  history: OrderStatusHistoryEntry[];
  showActor?: boolean;
}) {
  return (
    <Stack spacing={0}>
      {[...history].reverse().map((entry, index, list) => (
        <Stack
          key={`${entry.createdAt}-${entry.toStatus}`}
          direction="row"
          spacing={2}
        >
          <Stack sx={{ alignItems: 'center' }}>
            <Box
              sx={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                bgcolor: index === 0 ? 'primary.main' : 'grey.400',
                mt: 0.75,
              }}
            />
            {index < list.length - 1 && (
              <Box sx={{ width: 2, flex: 1, bgcolor: 'divider', my: 0.5 }} />
            )}
          </Stack>
          <Box sx={{ pb: 2.5 }}>
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: 'center', flexWrap: 'wrap' }}
            >
              <OrderStatusChip status={entry.toStatus} />
              <Typography variant="caption" color="text.secondary">
                {formatDateTime(entry.createdAt)}
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              {entry.fromStatus
                ? `${ORDER_STATUS_LABELS[entry.fromStatus]} → ${ORDER_STATUS_LABELS[entry.toStatus]}`
                : 'Замовлення створене'}
              {entry.reason && ` · ${entry.reason}`}
            </Typography>
            {showActor && (
              <Typography variant="caption" color="text.secondary">
                {entry.changedBy
                  ? entry.changedBy.email
                  : 'Система (обробка в черзі)'}
              </Typography>
            )}
          </Box>
        </Stack>
      ))}
    </Stack>
  );
}
