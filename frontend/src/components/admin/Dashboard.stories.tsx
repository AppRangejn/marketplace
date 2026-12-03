import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import { Grid } from '@mui/material';
import preview from '../../../.storybook/preview';
import { salesFixture } from '../../../.storybook/fixtures';
import { formatPrice } from '../../utils/format';
import { KpiCard } from './KpiCard';
import { SalesChart } from './SalesChart';
import { TopProductsTable } from './TopProductsTable';

const meta = preview.meta({
  title: 'Admin/Dashboard widgets',
  component: KpiCard,
  args: {
    label: 'Виручка',
    value: formatPrice(48250),
    icon: <PaymentsOutlinedIcon />,
    hint: 'Без скасованих',
  },
});

export const Kpi = meta.story({});

export const KpiLoading = meta.story({ args: { loading: true } });

export const KpiRow = meta.story({
  render: () => (
    <Grid container spacing={2}>
      <Grid size={4}>
        <KpiCard
          label="Виручка"
          value={formatPrice(48250)}
          icon={<PaymentsOutlinedIcon />}
        />
      </Grid>
      <Grid size={4}>
        <KpiCard
          label="Замовлення"
          value="57"
          icon={<ReceiptLongOutlinedIcon />}
          color="info"
        />
      </Grid>
      <Grid size={4}>
        <KpiCard
          label="Скасовано"
          value="4"
          icon={<ReceiptLongOutlinedIcon />}
          color="error"
        />
      </Grid>
    </Grid>
  ),
});

export const Chart = meta.story({
  render: () => <SalesChart days={salesFixture} />,
});

export const ChartEmpty = meta.story({
  render: () => <SalesChart days={[]} />,
});

export const TopProducts = meta.story({
  render: () => (
    <TopProductsTable
      products={[
        {
          productId: 'p1',
          name: 'Nova X1 Pro 256GB',
          unitsSold: 18,
          revenue: 14382,
        },
        {
          productId: 'p2',
          name: 'Noise Cancel 700',
          unitsSold: 11,
          revenue: 3839,
        },
        { productId: 'p3', name: 'Sport Buds', unitsSold: 9, revenue: 719.91 },
      ]}
    />
  ),
});
