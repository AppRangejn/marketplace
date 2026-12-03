import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import {
  Alert,
  Box,
  IconButton,
  Link,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { MAX_CART_ITEM_QUANTITY } from '../../constants/product.constants';
import { ROUTES } from '../../constants/routes';
import type { CartItem } from '../../types';
import { formatPrice } from '../../utils/format';
import { productImage } from '../../utils/image';
import { Price } from '../common/Price';
import { QuantityStepper } from '../product/QuantityStepper';

export interface CartItemRowProps {
  item: CartItem;
  onQuantityChange: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
  disabled?: boolean;
}

export function CartItemRow({
  item,
  onQuantityChange,
  onRemove,
  disabled,
}: CartItemRowProps) {
  const maxQuantity = Math.min(Math.max(item.stock, 1), MAX_CART_ITEM_QUANTITY);
  const unavailableText =
    item.stock === 0
      ? 'Товар закінчився — видаліть його з кошика, щоб оформити замовлення'
      : `Доступно лише ${item.stock} шт. — зменшіть кількість`;

  return (
    <Box sx={{ py: 2 }}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Link href={ROUTES.product(item.productId)} sx={{ flexShrink: 0 }}>
          <Box
            component="img"
            src={productImage(item.imageUrl)}
            alt={item.name}
            sx={{
              width: { xs: 72, sm: 96 },
              height: { xs: 72, sm: 96 },
              objectFit: 'contain',
              borderRadius: 1,
              bgcolor: '#fff',
            }}
          />
        </Link>
        <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
          <Stack
            direction="row"
            spacing={1}
            sx={{ justifyContent: 'space-between' }}
          >
            <Link
              href={ROUTES.product(item.productId)}
              color="text.primary"
              sx={{ fontWeight: 500 }}
            >
              {item.name}
            </Link>
            <Tooltip title="Видалити">
              <IconButton
                size="small"
                onClick={() => onRemove(item.productId)}
                disabled={disabled}
                aria-label={`Видалити ${item.name}`}
              >
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
          <Typography variant="body2" color="text.secondary">
            {formatPrice(item.price)} за шт.
          </Typography>
          <Stack
            direction="row"
            sx={{
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <QuantityStepper
              value={item.quantity}
              max={maxQuantity}
              size="small"
              disabled={disabled || item.stock === 0}
              onChange={(q) => onQuantityChange(item.productId, q)}
            />
            <Price value={item.lineTotal} size="small" />
          </Stack>
          {!item.isAvailable && (
            <Alert severity="warning" sx={{ py: 0 }}>
              {unavailableText}
            </Alert>
          )}
        </Stack>
      </Stack>
    </Box>
  );
}
