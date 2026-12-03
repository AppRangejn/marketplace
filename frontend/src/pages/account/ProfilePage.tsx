import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import {
  Button,
  Chip,
  Grid,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import type { ReactNode } from 'react';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { OrderCard } from '../../components/order/OrderCard';
import { ROUTES } from '../../constants/routes';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useGetMyOrdersQuery } from '../../store/api/ordersApi';
import { useGetMeQuery } from '../../store/api/usersApi';
import { formatDate } from '../../utils/format';

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Grid size={{ xs: 12, sm: 6 }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography component="div" sx={{ fontWeight: 500 }}>
        {value}
      </Typography>
    </Grid>
  );
}

export function ProfilePage() {
  useDocumentTitle('Профіль');
  const { data: me, isLoading, error, refetch } = useGetMeQuery();
  const { data: orders } = useGetMyOrdersQuery({ page: 1, limit: 2 });

  return (
    <Stack spacing={3}>
      <PageHeader title="Профіль" subtitle="Особисті дані вашого акаунту" />
      <Paper variant="outlined" sx={{ p: 3 }}>
        {error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : isLoading || !me ? (
          <Skeleton variant="rounded" height={100} />
        ) : (
          <Grid container spacing={2.5}>
            <Field label="Імʼя" value={me.name ?? '—'} />
            <Field label="Email" value={me.email} />
            <Field
              label="Роль"
              value={
                <Chip
                  size="small"
                  label={me.role === 'ADMIN' ? 'Адміністратор' : 'Покупець'}
                />
              }
            />
            <Field label="З нами з" value={formatDate(me.createdAt)} />
          </Grid>
        )}
      </Paper>

      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center' }}
      >
        <Typography variant="h5">Останні замовлення</Typography>
        <Button
          href={ROUTES.accountOrders}
          startIcon={<ReceiptLongOutlinedIcon />}
        >
          Усі замовлення{orders ? ` (${orders.meta.total})` : ''}
        </Button>
      </Stack>
      {orders?.items.length ? (
        <Stack spacing={2}>
          {orders.items.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </Stack>
      ) : (
        orders && (
          <Typography color="text.secondary">
            Ви ще нічого не замовляли.{' '}
            <Button href={ROUTES.catalog}>Перейти до каталогу</Button>
          </Typography>
        )
      )}
    </Stack>
  );
}
