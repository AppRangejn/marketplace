import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Grid,
  LinearProgress,
  Link,
  Paper,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useFormik } from 'formik';
import { useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { OrderHistoryTimeline } from '../../components/order/OrderHistoryTimeline';
import { OrderItemsTable } from '../../components/order/OrderItemsTable';
import { OrderProgress } from '../../components/order/OrderProgress';
import {
  OrderStatusChip,
  PaymentStatusChip,
} from '../../components/order/OrderStatusChip';
import {
  CUSTOMER_CANCELLABLE,
  NEW_ORDER_POLLING_MS,
} from '../../constants/order.constants';
import { ROUTES } from '../../constants/routes';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useNotify } from '../../hooks/useNotify';
import {
  useCancelMyOrderMutation,
  useGetMyOrderQuery,
} from '../../store/api/ordersApi';
import type { Order } from '../../types';
import { getErrorStatus } from '../../utils/errors';
import { formatDateTime, shortId } from '../../utils/format';
import {
  cancelOrderSchema,
  type CancelOrderFormValues,
} from '../../validation';

function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="h6" sx={{ mb: 1.5 }}>
        {title}
      </Typography>
      {children}
    </Paper>
  );
}

function CancelOrderDialog({
  order,
  open,
  onClose,
}: {
  order: Order;
  open: boolean;
  onClose: () => void;
}) {
  const [cancelOrder, { isLoading }] = useCancelMyOrderMutation();
  const notify = useNotify();
  const formik = useFormik<CancelOrderFormValues>({
    initialValues: { reason: '' },
    validationSchema: cancelOrderSchema,
    onSubmit: async ({ reason }) => {
      const result = await cancelOrder({
        id: order.id,
        reason: reason.trim() || undefined,
      });
      if ('error' in result) return;
      notify.success(
        'Замовлення скасовано',
        'Товари повернулися на склад, кошти буде повернено.',
      );
      onClose();
    },
  });

  return (
    <ConfirmDialog
      open={open}
      title={`Скасувати замовлення №${shortId(order.id)}?`}
      description="Замовлення буде скасовано, а оплачені кошти — повернено."
      confirmLabel="Скасувати замовлення"
      cancelLabel="Залишити"
      destructive
      loading={isLoading}
      onClose={onClose}
      onConfirm={() => void formik.submitForm()}
    >
      <TextField
        name="reason"
        label="Причина (необовʼязково)"
        multiline
        minRows={2}
        fullWidth
        value={formik.values.reason}
        onChange={formik.handleChange}
        onBlur={formik.handleBlur}
        error={formik.touched.reason && !!formik.errors.reason}
        helperText={formik.touched.reason && formik.errors.reason}
        sx={{ mt: 2 }}
      />
    </ConfirmDialog>
  );
}

function PlacedDialog({
  order,
  open,
  onClose,
}: {
  order: Order;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogContent sx={{ textAlign: 'center', pt: 4 }}>
        <CheckCircleOutlineIcon color="success" sx={{ fontSize: 72 }} />
        <Typography variant="h4" gutterBottom sx={{ mt: 1 }}>
          Дякуємо за замовлення!
        </Typography>
        <Typography color="text.secondary">
          Замовлення №{shortId(order.id)} прийнято. Оплата обробляється — статус
          на цій сторінці оновиться автоматично.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center', pb: 3, gap: 1 }}>
        <Button href={ROUTES.catalog}>Продовжити покупки</Button>
        <Button variant="contained" onClick={onClose}>
          Переглянути замовлення
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function AccountOrderDetailsPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [placedOpen, setPlacedOpen] = useState(
    () => !!(location.state as { justPlaced?: boolean } | null)?.justPlaced,
  );
  const [cancelOpen, setCancelOpen] = useState(false);

  const { data: order, isLoading, error, refetch } = useGetMyOrderQuery(id);
  const isPending = order?.status === 'NEW';
  useGetMyOrderQuery(id, {
    skip: !isPending,
    pollingInterval: NEW_ORDER_POLLING_MS,
  });
  useDocumentTitle(order ? `Замовлення №${shortId(order.id)}` : 'Замовлення');

  const closePlaced = () => {
    setPlacedOpen(false);
    navigate(location.pathname, { replace: true, state: null });
  };

  if (isLoading) return <Skeleton variant="rounded" height={400} />;
  const status = getErrorStatus(error);
  if (status === 404 || status === 403 || status === 400) {
    return (
      <EmptyState
        icon={<SearchOffIcon />}
        title="Замовлення не знайдено"
        action={
          <Button variant="contained" href={ROUTES.accountOrders}>
            Мої замовлення
          </Button>
        }
      />
    );
  }
  if (error || !order)
    return <ErrorState error={error} onRetry={() => void refetch()} />;

  const cancelReason =
    order.status === 'CANCELLED' ? order.statusHistory.at(-1)?.reason : null;
  const canCancel = CUSTOMER_CANCELLABLE.includes(order.status);

  return (
    <Stack spacing={2.5}>
      <Breadcrumbs>
        <Link href={ROUTES.accountOrders} underline="hover" color="inherit">
          Мої замовлення
        </Link>
        <Typography color="text.primary">№{shortId(order.id)}</Typography>
      </Breadcrumbs>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
      >
        <Box>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Typography variant="h3" component="h1">
              Замовлення №{shortId(order.id)}
            </Typography>
            <OrderStatusChip status={order.status} size="medium" />
          </Stack>
          <Typography color="text.secondary">
            від {formatDateTime(order.createdAt)}
          </Typography>
        </Box>
        {canCancel && (
          <Button
            color="error"
            variant="outlined"
            onClick={() => setCancelOpen(true)}
          >
            Скасувати замовлення
          </Button>
        )}
      </Stack>

      {isPending && (
        <Box>
          <Alert severity="info">
            Обробляємо оплату… Сторінка оновиться автоматично.
          </Alert>
          <LinearProgress sx={{ mt: -0.5, borderRadius: 1 }} />
        </Box>
      )}

      <Paper variant="outlined" sx={{ p: 3 }}>
        <OrderProgress status={order.status} cancelReason={cancelReason} />
      </Paper>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 8 }}>
          <InfoCard title="Товари">
            <OrderItemsTable items={order.items} total={order.totalAmount} />
          </InfoCard>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Stack spacing={2.5}>
            <InfoCard title="Доставка">
              <Typography variant="body2">{order.shippingAddress}</Typography>
              {order.comment && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 1 }}
                >
                  Коментар: {order.comment}
                </Typography>
              )}
            </InfoCard>
            <InfoCard title="Оплата">
              {order.payment ? (
                <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
                  <PaymentStatusChip status={order.payment.status} />
                  {order.payment.failureReason && (
                    <Alert severity="error" variant="outlined">
                      {order.payment.failureReason}
                    </Alert>
                  )}
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  —
                </Typography>
              )}
            </InfoCard>
            <InfoCard title="Історія статусів">
              <OrderHistoryTimeline history={order.statusHistory} />
            </InfoCard>
          </Stack>
        </Grid>
      </Grid>

      <CancelOrderDialog
        order={order}
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
      />
      <PlacedDialog order={order} open={placedOpen} onClose={closePlaced} />
    </Stack>
  );
}
