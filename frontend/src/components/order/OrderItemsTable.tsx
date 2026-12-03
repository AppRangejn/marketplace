import {
  Link,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { ROUTES } from '../../constants/routes';
import type { OrderItem } from '../../types';
import { formatPrice } from '../../utils/format';

export function OrderItemsTable({
  items,
  total,
}: {
  items: OrderItem[];
  total: number;
}) {
  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Товар</TableCell>
          <TableCell align="right">Ціна</TableCell>
          <TableCell align="right">К-сть</TableCell>
          <TableCell align="right">Сума</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.productId}>
            <TableCell>
              <Link href={ROUTES.product(item.productId)} color="text.primary">
                {item.productName}
              </Link>
            </TableCell>
            <TableCell align="right">{formatPrice(item.unitPrice)}</TableCell>
            <TableCell align="right">{item.quantity}</TableCell>
            <TableCell align="right">{formatPrice(item.lineTotal)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3} align="right">
            <Typography sx={{ fontWeight: 700 }}>Разом</Typography>
          </TableCell>
          <TableCell align="right">
            <Typography sx={{ fontWeight: 700 }}>
              {formatPrice(total)}
            </Typography>
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}
