import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import { Button, Pagination, Skeleton, Stack, Tab, Tabs } from '@mui/material';
import { useSearchParams } from 'react-router';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { OrderCard } from '../../components/order/OrderCard';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
} from '../../constants/order.constants';
import { ORDERS_PAGE_SIZE } from '../../constants/pagination.constants';
import { ROUTES } from '../../constants/routes';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useGetMyOrdersQuery } from '../../store/api/ordersApi';
import type { OrderStatus } from '../../types';
import { parsePositiveInt } from '../../utils/query-params';

export function AccountOrdersPage() {
  useDocumentTitle('Мої замовлення');
  const [params, setParams] = useSearchParams();
  const rawStatus = params.get('status') as OrderStatus | null;
  const status =
    rawStatus && ORDER_STATUSES.includes(rawStatus) ? rawStatus : undefined;
  const page = parsePositiveInt(params.get('page'), 1);
  const { data, isLoading, isFetching, error, refetch } = useGetMyOrdersQuery({
    status,
    page,
    limit: ORDERS_PAGE_SIZE,
  });

  const update = (patch: Record<string, string | undefined>) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(patch).forEach(([k, v]) =>
        v ? next.set(k, v) : next.delete(k),
      );
      return next;
    });

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Мої замовлення"
        subtitle={data ? `Усього: ${data.meta.total}` : undefined}
      />
      <Tabs
        value={status ?? 'ALL'}
        onChange={(_e, v: string) =>
          update({ status: v === 'ALL' ? undefined : v, page: undefined })
        }
        variant="scrollable"
        allowScrollButtonsMobile
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab value="ALL" label="Усі" />
        {ORDER_STATUSES.map((s) => (
          <Tab key={s} value={s} label={ORDER_STATUS_LABELS[s]} />
        ))}
      </Tabs>

      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : isLoading ? (
        Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} variant="rounded" height={140} />
        ))
      ) : !data?.items.length ? (
        <EmptyState
          icon={<ReceiptLongOutlinedIcon />}
          title={
            status ? 'Немає замовлень з таким статусом' : 'Замовлень ще немає'
          }
          description={
            status
              ? 'Оберіть інший статус.'
              : 'Оформіть перше замовлення — воно зʼявиться тут.'
          }
          action={
            !status && (
              <Button variant="contained" href={ROUTES.catalog}>
                До каталогу
              </Button>
            )
          }
        />
      ) : (
        <Stack
          spacing={2}
          sx={{ opacity: isFetching ? 0.6 : 1, transition: 'opacity .2s' }}
        >
          {data.items.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </Stack>
      )}

      {data && data.meta.totalPages > 1 && (
        <Stack sx={{ alignItems: 'center' }}>
          <Pagination
            count={data.meta.totalPages}
            page={page}
            onChange={(_e, p) =>
              update({ page: p > 1 ? String(p) : undefined })
            }
            color="primary"
            shape="rounded"
          />
        </Stack>
      )}
    </Stack>
  );
}
