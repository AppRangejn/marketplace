import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCartOutlined';
import ShoppingCartCheckoutIcon from '@mui/icons-material/ShoppingCartCheckout';
import {
  Badge,
  Box,
  Card,
  Chip,
  CircularProgress,
  IconButton,
  Link,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { ROUTES } from '../../constants/routes';
import type { Product } from '../../types';
import { formatPrice } from '../../utils/format';
import { PRODUCT_IMAGE_PLACEHOLDER, productImage } from '../../utils/image';
import { getStockState } from '../../utils/stock';
import { StockBadge } from './StockBadge';

export interface ProductCardProps {
  product: Product;
  inCartQuantity?: number;
  canBuy?: boolean;
  adding?: boolean;
  onAddToCart?: (product: Product) => void;
}

const NEW_PRODUCT_DAYS = 14;

export function ProductCard({
  product,
  inCartQuantity = 0,
  canBuy = true,
  adding,
  onAddToCart,
}: ProductCardProps) {
  const [now] = useState(Date.now);
  const stockState = getStockState(product.stock);
  const isNew =
    now - new Date(product.createdAt).getTime() < NEW_PRODUCT_DAYS * 86_400_000;
  const href = ROUTES.product(product.id);
  const outOfStock = stockState === 'out';

  return (
    <Card
      component="article"
      aria-label={product.name}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        p: 1.5,
        transition: 'box-shadow .15s',
        '&:hover': { boxShadow: '0 4px 16px rgba(31, 41, 51, .12)' },
      }}
    >
      <Box
        component={Link}
        href={href}
        sx={{ position: 'relative', display: 'block', mb: 1.5 }}
      >
        <Stack
          direction="row"
          spacing={0.5}
          sx={{ position: 'absolute', top: 0, left: 0, zIndex: 1 }}
        >
          {isNew && <Chip label="Новинка" color="secondary" />}
          {stockState === 'low' && (
            <Chip
              label="Закінчується"
              color="warning"
              variant="outlined"
              sx={{ bgcolor: '#fff' }}
            />
          )}
        </Stack>
        <Box
          component="img"
          src={productImage(product.imageUrl)}
          alt={product.name}
          loading="lazy"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src =
              PRODUCT_IMAGE_PLACEHOLDER;
          }}
          sx={{
            width: '100%',
            aspectRatio: '1 / 1',
            objectFit: 'contain',
            display: 'block',
            opacity: outOfStock ? 0.45 : 1,
          }}
        />
      </Box>

      <Link
        href={href}
        color="text.primary"
        underline="hover"
        sx={{
          fontSize: '0.875rem',
          lineHeight: 1.4,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          minHeight: '2.8em',
          mb: 0.75,
        }}
      >
        {product.name}
      </Link>
      <StockBadge stock={product.stock} />

      <Stack
        direction="row"
        sx={{
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          mt: 'auto',
          pt: 1,
        }}
      >
        <Typography
          component="span"
          sx={{
            fontSize: '1.25rem',
            fontWeight: 700,
            lineHeight: 1.2,
            color: outOfStock ? 'text.secondary' : 'text.primary',
          }}
        >
          {formatPrice(product.price)}
        </Typography>
        {canBuy &&
          (inCartQuantity > 0 ? (
            <Tooltip title="Перейти в кошик">
              <IconButton
                href={ROUTES.cart}
                color="success"
                aria-label={`У кошику: ${inCartQuantity}`}
              >
                <Badge badgeContent={inCartQuantity} color="success">
                  <ShoppingCartCheckoutIcon />
                </Badge>
              </IconButton>
            </Tooltip>
          ) : (
            <Tooltip
              title={outOfStock ? 'Немає в наявності' : 'Додати в кошик'}
            >
              <span>
                <IconButton
                  color="primary"
                  aria-label="Купити"
                  disabled={outOfStock || adding}
                  onClick={() => onAddToCart?.(product)}
                >
                  {adding ? (
                    <CircularProgress size={22} />
                  ) : (
                    <AddShoppingCartIcon />
                  )}
                </IconButton>
              </span>
            </Tooltip>
          ))}
      </Stack>
    </Card>
  );
}
