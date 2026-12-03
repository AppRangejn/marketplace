import { Box, Paper, Skeleton, Typography, useTheme } from '@mui/material';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DailySales } from '../../types';
import { formatNumber, formatPrice, formatShortDay } from '../../utils/format';

export interface SalesChartProps {
  days: DailySales[];
  loading?: boolean;
  height?: number;
}

export function SalesChart({ days, loading, height = 320 }: SalesChartProps) {
  const theme = useTheme();
  const revenueColor = theme.palette.primary.main;
  const ordersColor = theme.palette.secondary.main;

  return (
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Продажі по днях
      </Typography>
      {loading ? (
        <Skeleton variant="rounded" height={height} />
      ) : days.length === 0 ? (
        <Box
          sx={{
            height,
            display: 'grid',
            placeItems: 'center',
            color: 'text.secondary',
          }}
        >
          Немає даних за період
        </Box>
      ) : (
        <Box sx={{ width: '100%', height }}>
          <ResponsiveContainer>
            <ComposedChart
              data={days}
              margin={{ top: 8, right: 8, bottom: 0, left: 8 }}
            >
              <defs>
                <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={revenueColor}
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="100%"
                    stopColor={revenueColor}
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={theme.palette.divider}
              />
              <XAxis
                dataKey="date"
                tickFormatter={formatShortDay}
                tick={{ fontSize: 12 }}
                minTickGap={16}
              />
              <YAxis
                yAxisId="revenue"
                tickFormatter={(v: number) => formatNumber(v)}
                tick={{ fontSize: 12 }}
                width={72}
              />
              <YAxis
                yAxisId="orders"
                orientation="right"
                allowDecimals={false}
                tick={{ fontSize: 12 }}
                width={32}
              />
              <Tooltip
                labelFormatter={(label) => formatShortDay(String(label))}
                formatter={(value, name) =>
                  name === 'Виручка'
                    ? formatPrice(Number(value))
                    : formatNumber(Number(value))
                }
              />
              <Legend />
              <Bar
                yAxisId="orders"
                dataKey="orders"
                name="Замовлення"
                fill={ordersColor}
                opacity={0.75}
                barSize={14}
                radius={[4, 4, 0, 0]}
              />
              <Area
                yAxisId="revenue"
                type="monotone"
                dataKey="revenue"
                name="Виручка"
                stroke={revenueColor}
                strokeWidth={2}
                fill="url(#revenueFill)"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </Box>
      )}
    </Paper>
  );
}
