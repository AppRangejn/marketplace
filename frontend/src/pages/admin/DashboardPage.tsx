import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { Button, Grid, Paper, Stack } from '@mui/material';
import { useState } from 'react';
import { KpiCard } from '../../components/admin/KpiCard';
import { SalesChart } from '../../components/admin/SalesChart';
import { TopProductsTable } from '../../components/admin/TopProductsTable';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { DateRangeFilter } from '../../components/forms/DateRangeFilter';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useNotify } from '../../hooks/useNotify';
import {
  useExportSalesCsvMutation,
  useGetSalesByDayQuery,
  useGetSalesSummaryQuery,
  useGetTopProductsQuery,
} from '../../store/api/analyticsApi';
import { lastDaysRange } from '../../utils/date';
import { downloadFile } from '../../utils/download';
import { formatDate, formatNumber, formatPrice } from '../../utils/format';
import type { DateRangeValues } from '../../validation';

const DEFAULT_DAYS = 30;
const TOP_PRODUCTS_LIMIT = 5;

export default function DashboardPage() {
  useDocumentTitle('Дашборд');
  const [range, setRange] = useState<DateRangeValues>(() =>
    lastDaysRange(DEFAULT_DAYS),
  );
  const summary = useGetSalesSummaryQuery(range);
  const byDay = useGetSalesByDayQuery(range);
  const top = useGetTopProductsQuery({ ...range, limit: TOP_PRODUCTS_LIMIT });
  const [exportCsv, { isLoading: exporting }] = useExportSalesCsvMutation();
  const notify = useNotify();

  const s = summary.data;
  const loading = summary.isFetching;

  const handleExport = async () => {
    const result = await exportCsv(range);
    if ('error' in result) return;
    downloadFile(
      result.data,
      `sales_${range.from}_${range.to}.csv`,
      'text/csv;charset=utf-8',
    );
    notify.success(
      'Звіт сформовано',
      `Продажі з ${formatDate(range.from)} по ${formatDate(range.to)}`,
    );
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Дашборд"
        subtitle="Продажі та замовлення за обраний період"
        actions={
          <Button
            variant="contained"
            startIcon={<FileDownloadOutlinedIcon />}
            loading={exporting}
            onClick={() => void handleExport()}
          >
            Експорт CSV
          </Button>
        }
      />
      <Paper variant="outlined" sx={{ p: 2 }}>
        <DateRangeFilter value={range} onChange={setRange} />
      </Paper>

      {summary.error ? (
        <ErrorState
          error={summary.error}
          onRetry={() => void summary.refetch()}
        />
      ) : (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, lg: 'grow' }}>
            <KpiCard
              label="Виручка"
              value={formatPrice(s?.revenue ?? 0)}
              icon={<PaymentsOutlinedIcon />}
              loading={loading}
              hint="Без скасованих"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 'grow' }}>
            <KpiCard
              label="Замовлення"
              value={formatNumber(s?.ordersCount ?? 0)}
              icon={<ReceiptLongOutlinedIcon />}
              color="info"
              loading={loading}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 'grow' }}>
            <KpiCard
              label="Середній чек"
              value={formatPrice(s?.averageOrderValue ?? 0)}
              icon={<TrendingUpIcon />}
              color="success"
              loading={loading}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 'grow' }}>
            <KpiCard
              label="Продано товарів"
              value={formatNumber(s?.itemsSold ?? 0)}
              icon={<Inventory2OutlinedIcon />}
              color="secondary"
              loading={loading}
              hint="шт."
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 'grow' }}>
            <KpiCard
              label="Скасовано"
              value={formatNumber(s?.cancelledCount ?? 0)}
              icon={<CancelOutlinedIcon />}
              color="error"
              loading={loading}
            />
          </Grid>
        </Grid>
      )}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          {byDay.error ? (
            <ErrorState
              error={byDay.error}
              onRetry={() => void byDay.refetch()}
            />
          ) : (
            <SalesChart
              days={byDay.data?.days ?? []}
              loading={byDay.isFetching}
            />
          )}
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <TopProductsTable
            products={top.data ?? []}
            loading={top.isFetching}
          />
        </Grid>
      </Grid>
    </Stack>
  );
}
