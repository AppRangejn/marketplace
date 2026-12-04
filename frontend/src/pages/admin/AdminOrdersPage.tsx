import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SearchIcon from '@mui/icons-material/Search';
import {
  Box,
  Button,
  Chip,
  InputAdornment,
  Link,
  MenuItem,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { AdminOrderDialog } from '../../components/admin/AdminOrderDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import {
  OrderStatusChip,
  PaymentStatusChip,
} from '../../components/order/OrderStatusChip';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
} from '../../constants/order.constants';
import {
  ADMIN_PAGE_SIZE_OPTIONS,
  DEFAULT_ADMIN_PAGE_SIZE,
} from '../../constants/pagination.constants';
import { SEARCH_DEBOUNCE_MS } from '../../constants/ui.constants';
import { useDebounce } from '../../hooks/useDebounce';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useGetAdminOrdersQuery } from '../../store/api/ordersApi';
import type { OrderStatus } from '../../types';
import {
  formatDateTime,
  formatItemsCount,
  formatPrice,
  shortId,
} from '../../utils/format';

interface Filters {
  status: OrderStatus | '';
  customerEmail: string;
  from: string;
  to: string;
  customer: { id: string; email: string } | null;
}

const EMPTY_FILTERS: Filters = {
  status: '',
  customerEmail: '',
  from: '',
  to: '',
  customer: null,
};

export default function AdminOrdersPage() {
  useDocumentTitle('Замовлення');
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(DEFAULT_ADMIN_PAGE_SIZE);
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  const email = useDebounce(filters.customerEmail.trim(), SEARCH_DEBOUNCE_MS);
  const invalidRange =
    !!filters.from && !!filters.to && filters.to < filters.from;

  const { data, isLoading, isFetching, error, refetch } =
    useGetAdminOrdersQuery(
      {
        status: filters.status || undefined,
        customerEmail: email || undefined,
        userId: filters.customer?.id,
        from: filters.from || undefined,
        to: filters.to || undefined,
        page: page + 1,
        limit,
      },
      { skip: invalidRange },
    );

  const patch = (p: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...p }));
    setPage(0);
  };
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS);

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Замовлення"
        subtitle={data ? `Знайдено: ${data.meta.total}` : undefined}
      />

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          sx={{ alignItems: { md: 'flex-start' } }}
        >
          <TextField
            select
            label="Статус"
            value={filters.status}
            onChange={(e) =>
              patch({ status: e.target.value as OrderStatus | '' })
            }
            sx={{ width: { md: 190 }, flexShrink: 0 }}
            fullWidth={false}
            slotProps={{
              inputLabel: { shrink: true },
              select: { displayEmpty: true },
            }}
          >
            <MenuItem value="">Усі статуси</MenuItem>
            {ORDER_STATUSES.map((s) => (
              <MenuItem key={s} value={s}>
                {ORDER_STATUS_LABELS[s]}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            placeholder="Email покупця"
            value={filters.customerEmail}
            onChange={(e) => patch({ customerEmail: e.target.value })}
            sx={{ flex: 1, minWidth: { md: 240 } }}
            fullWidth={false}
            slotProps={{
              htmlInput: { maxLength: 254 },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              },
            }}
          />
          <TextField
            type="date"
            label="З"
            fullWidth={false}
            sx={{ width: { md: 170 }, flexShrink: 0 }}
            value={filters.from}
            onChange={(e) => patch({ from: e.target.value })}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            type="date"
            label="По"
            fullWidth={false}
            sx={{ width: { md: 170 }, flexShrink: 0 }}
            value={filters.to}
            onChange={(e) => patch({ to: e.target.value })}
            error={invalidRange}
            helperText={invalidRange ? 'Раніше початкової дати' : undefined}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          {hasFilters && (
            <Button
              color="inherit"
              onClick={() => patch(EMPTY_FILTERS)}
              sx={{ height: 40 }}
            >
              Скинути
            </Button>
          )}
        </Stack>
        {filters.customer && (
          <Box sx={{ mt: 1.5 }}>
            <Chip
              label={`Покупець: ${filters.customer.email}`}
              onDelete={() => patch({ customer: null })}
              color="primary"
              variant="outlined"
            />
          </Box>
        )}
      </Paper>

      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <Paper variant="outlined">
          <TableContainer
            sx={{
              opacity: isFetching && !isLoading ? 0.6 : 1,
              transition: 'opacity .2s',
            }}
          >
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>№</TableCell>
                  <TableCell>Дата</TableCell>
                  <TableCell>Покупець</TableCell>
                  <TableCell>Товари</TableCell>
                  <TableCell align="right">Сума</TableCell>
                  <TableCell>Оплата</TableCell>
                  <TableCell>Статус</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoading
                  ? Array.from({ length: 6 }, (_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={7}>
                          <Skeleton height={32} />
                        </TableCell>
                      </TableRow>
                    ))
                  : data?.items.map((o) => (
                      <TableRow
                        key={o.id}
                        hover
                        onClick={() => setOpenOrderId(o.id)}
                        sx={{ cursor: 'pointer' }}
                      >
                        <TableCell>
                          <Typography
                            color="primary"
                            sx={{ fontFamily: 'monospace', fontWeight: 600 }}
                          >
                            {shortId(o.id)}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          {formatDateTime(o.createdAt)}
                        </TableCell>
                        <TableCell>
                          <Link
                            component="button"
                            underline="hover"
                            color="inherit"
                            onClick={(e) => {
                              e.stopPropagation();
                              patch({
                                customer: {
                                  id: o.customer.id,
                                  email: o.customer.email,
                                },
                              });
                            }}
                            title="Усі замовлення покупця"
                          >
                            {o.customer.email}
                          </Link>
                        </TableCell>
                        <TableCell>
                          {formatItemsCount(
                            o.items.reduce((sum, i) => sum + i.quantity, 0),
                          )}
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{ whiteSpace: 'nowrap', fontWeight: 600 }}
                        >
                          {formatPrice(o.totalAmount)}
                        </TableCell>
                        <TableCell>
                          {o.payment ? (
                            <PaymentStatusChip status={o.payment.status} />
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        <TableCell>
                          <OrderStatusChip status={o.status} />
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </TableContainer>
          {!isLoading && data?.items.length === 0 && (
            <EmptyState
              icon={<ReceiptLongOutlinedIcon />}
              title="Замовлень не знайдено"
              description="Змініть параметри фільтрації."
            />
          )}
          <TablePagination
            component="div"
            count={data?.meta.total ?? 0}
            page={
              data && page >= data.meta.totalPages && data.meta.totalPages > 0
                ? 0
                : page
            }
            onPageChange={(_e, p) => setPage(p)}
            rowsPerPage={limit}
            rowsPerPageOptions={ADMIN_PAGE_SIZE_OPTIONS}
            onRowsPerPageChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(0);
            }}
            labelRowsPerPage="На сторінці:"
            labelDisplayedRows={({ from, to, count }) =>
              `${from}–${to} з ${count}`
            }
          />
        </Paper>
      )}

      <AdminOrderDialog
        orderId={openOrderId}
        onClose={() => setOpenOrderId(null)}
      />
    </Stack>
  );
}
