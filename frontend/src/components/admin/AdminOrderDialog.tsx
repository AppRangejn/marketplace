import CloseIcon from '@mui/icons-material/Close';
import {
  Alert,
  Box,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import type { FormikHelpers } from 'formik';
import type { ReactNode } from 'react';
import {
  ADMIN_STATUS_TRANSITIONS,
  NEW_ORDER_POLLING_MS,
  ORDER_STATUS_LABELS,
} from '../../constants/order.constants';
import { useNotify } from '../../hooks/useNotify';
import {
  useGetAdminOrderQuery,
  useUpdateOrderStatusMutation,
} from '../../store/api/ordersApi';
import type { OrderStatus } from '../../types';
import { getFieldErrors } from '../../utils/errors';
import { formatDateTime, shortId } from '../../utils/format';
import type { OrderStatusFormValues } from '../../validation';
import { ErrorState } from '../common/ErrorState';
import { OrderStatusForm } from '../forms/OrderStatusForm';
import { OrderHistoryTimeline } from '../order/OrderHistoryTimeline';
import { OrderItemsTable } from '../order/OrderItemsTable';
import { OrderStatusChip, PaymentStatusChip } from '../order/OrderStatusChip';

export interface AdminOrderDialogProps {
  orderId: string | null;
  onClose: () => void;
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" component="div">
        {children}
      </Typography>
    </Box>
  );
}

export function AdminOrderDialog({ orderId, onClose }: AdminOrderDialogProps) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('md'));
  const {
    data: order,
    isLoading,
    error,
    refetch,
    currentData,
  } = useGetAdminOrderQuery(orderId ?? '', {
    skip: !orderId,
  });
  const isNew = currentData?.status === 'NEW';
  useGetAdminOrderQuery(orderId ?? '', {
    skip: !orderId || !isNew,
    pollingInterval: NEW_ORDER_POLLING_MS,
  });
  const [updateStatus] = useUpdateOrderStatusMutation();
  const notify = useNotify();

  const allowed = order ? ADMIN_STATUS_TRANSITIONS[order.status] : [];

  const handleStatus = async (
    values: OrderStatusFormValues,
    helpers: FormikHelpers<OrderStatusFormValues>,
  ) => {
    if (!order || !values.status) return;
    const result = await updateStatus({
      id: order.id,
      status: values.status as OrderStatus,
      reason: values.reason.trim() || undefined,
    });
    if ('error' in result) {
      helpers.setErrors(getFieldErrors(result.error));
      return;
    }
    helpers.resetForm();
    notify.success(
      'Статус змінено',
      `Замовлення №${shortId(order.id)}: ${ORDER_STATUS_LABELS[result.data.status]}`,
    );
  };

  return (
    <Dialog
      open={!!orderId}
      onClose={onClose}
      fullWidth
      maxWidth="lg"
      fullScreen={fullScreen}
    >
      <DialogTitle sx={{ pr: 6 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <span>Замовлення №{orderId ? shortId(orderId) : ''}</span>
          {order && <OrderStatusChip status={order.status} />}
        </Stack>
        <IconButton
          onClick={onClose}
          sx={{ position: 'absolute', right: 12, top: 12 }}
          aria-label="Закрити"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        {isLoading ? (
          <Stack spacing={2}>
            <Skeleton variant="rounded" height={80} />
            <Skeleton variant="rounded" height={200} />
          </Stack>
        ) : error || !order ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : (
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 8 }}>
              <Stack spacing={3}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InfoRow label="Покупець">
                      {order.customer.name ?? '—'} · {order.customer.email}
                    </InfoRow>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InfoRow label="Створено">
                      {formatDateTime(order.createdAt)}
                    </InfoRow>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InfoRow label="Доставка">{order.shippingAddress}</InfoRow>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <InfoRow label="Оплата">
                      {order.payment ? (
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: 'center' }}
                        >
                          <PaymentStatusChip status={order.payment.status} />
                          {order.payment.providerRef && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {order.payment.providerRef}
                            </Typography>
                          )}
                        </Stack>
                      ) : (
                        '—'
                      )}
                    </InfoRow>
                  </Grid>
                  {order.comment && (
                    <Grid size={12}>
                      <InfoRow label="Коментар покупця">
                        {order.comment}
                      </InfoRow>
                    </Grid>
                  )}
                </Grid>
                {order.payment?.failureReason && (
                  <Alert severity="error">
                    Оплата не пройшла: {order.payment.failureReason}
                  </Alert>
                )}
                <OrderItemsTable
                  items={order.items}
                  total={order.totalAmount}
                />
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Stack spacing={3}>
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="h6" sx={{ mb: 1.5 }}>
                    Змінити статус
                  </Typography>
                  {allowed.length ? (
                    <OrderStatusForm
                      allowedStatuses={allowed}
                      onSubmit={handleStatus}
                    />
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      Замовлення у фінальному статусі — змінити його вже не
                      можна.
                    </Typography>
                  )}
                  {order.status === 'NEW' && (
                    <Alert severity="info" sx={{ mt: 2 }}>
                      Переведення в «В обробці» відбувається автоматично після
                      оплати.
                    </Alert>
                  )}
                </Paper>
                <Divider />
                <Box>
                  <Typography variant="h6" sx={{ mb: 1 }}>
                    Історія
                  </Typography>
                  <OrderHistoryTimeline
                    history={order.statusHistory}
                    showActor
                  />
                </Box>
              </Stack>
            </Grid>
          </Grid>
        )}
      </DialogContent>
    </Dialog>
  );
}
