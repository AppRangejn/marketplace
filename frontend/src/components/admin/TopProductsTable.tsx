import {
  Link,
  Paper,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { ROUTES } from '../../constants/routes';
import type { TopProduct } from '../../types';
import { formatNumber, formatPrice } from '../../utils/format';

export function TopProductsTable({
  products,
  loading,
}: {
  products: TopProduct[];
  loading?: boolean;
}) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, height: '100%' }}>
      <Typography variant="h5" sx={{ mb: 1 }}>
        Топ товарів
      </Typography>
      <Table size="small" sx={{ '& td, & th': { px: 1 } }}>
        <TableHead>
          <TableRow>
            <TableCell>#</TableCell>
            <TableCell>Товар</TableCell>
            <TableCell align="right">Продано</TableCell>
            <TableCell align="right">Виручка</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading
            ? Array.from({ length: 5 }, (_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={4}>
                    <Skeleton />
                  </TableCell>
                </TableRow>
              ))
            : products.map((p, i) => (
                <TableRow key={p.productId} hover>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell sx={{ maxWidth: 160 }}>
                    <Link
                      href={ROUTES.product(p.productId)}
                      underline="hover"
                      color="inherit"
                      noWrap
                      sx={{ display: 'block' }}
                    >
                      {p.name}
                    </Link>
                  </TableCell>
                  <TableCell align="right">
                    {formatNumber(p.unitsSold)}
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {formatPrice(p.revenue)}
                  </TableCell>
                </TableRow>
              ))}
          {!loading && products.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={4}
                align="center"
                sx={{ color: 'text.secondary', py: 3 }}
              >
                Продажів за період немає
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </Paper>
  );
}
