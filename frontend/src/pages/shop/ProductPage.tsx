import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Chip,
  Divider,
  Grid,
  Link,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useParams } from 'react-router';
import { LinkBehavior } from '../../components/common/LinkBehavior';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { Price } from '../../components/common/Price';
import { ProductGrid } from '../../components/product/ProductGrid';
import { QuantityStepper } from '../../components/product/QuantityStepper';
import { StockBadge } from '../../components/product/StockBadge';
import {
  MAX_CART_ITEM_QUANTITY,
  SIMILAR_PRODUCTS_LIMIT,
} from '../../constants/product.constants';
import { catalogUrl, ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  useGetProductQuery,
  useGetProductsQuery,
} from '../../store/api/productsApi';
import type { Product } from '../../types';
import { getErrorStatus } from '../../utils/errors';
import { formatPrice } from '../../utils/format';
import { productImage, PRODUCT_IMAGE_PLACEHOLDER } from '../../utils/image';

function BuyBox({ product }: { product: Product }) {
  const { isAdmin } = useAuth();
  const { addToCart, isAdding, quantityOf, canBuy } = useCart();
  const [quantity, setQuantity] = useState(1);
  const inCart = quantityOf(product.id);
  const maxToAdd = Math.max(
    0,
    Math.min(product.stock, MAX_CART_ITEM_QUANTITY) - inCart,
  );

  return (
    <Paper
      variant="outlined"
      sx={{ p: 3, position: { md: 'sticky' }, top: { md: 100 } }}
    >
      <Stack spacing={2}>
        <StockBadge stock={product.stock} showCount />
        <Price value={product.price} size="large" />
        {isAdmin ? (
          <Alert severity="info" icon={<AdminPanelSettingsOutlinedIcon />}>
            Адміністратор не може купувати. Залишок: {product.stock} шт.
            <Box sx={{ mt: 1 }}>
              <Button
                size="small"
                variant="outlined"
                href={ROUTES.adminProducts}
              >
                Керувати товарами
              </Button>
            </Box>
          </Alert>
        ) : product.stock > 0 ? (
          <>
            {maxToAdd > 0 && (
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <QuantityStepper
                  value={Math.min(quantity, maxToAdd)}
                  onChange={setQuantity}
                  max={maxToAdd}
                />
                <Typography variant="body2" color="text.secondary">
                  {formatPrice(product.price * Math.min(quantity, maxToAdd))}
                </Typography>
              </Stack>
            )}
            {maxToAdd > 0 && canBuy && (
              <Button
                variant="contained"
                size="large"
                startIcon={<ShoppingCartOutlinedIcon />}
                loading={isAdding}
                onClick={async () => {
                  if (await addToCart(product, Math.min(quantity, maxToAdd)))
                    setQuantity(1);
                }}
              >
                Купити
              </Button>
            )}
            {inCart > 0 && (
              <Button
                variant="outlined"
                color="success"
                size="large"
                href={ROUTES.cart}
              >
                У кошику {inCart} шт. — оформити
              </Button>
            )}
          </>
        ) : (
          <Alert severity="warning">
            Товар закінчився. Загляньте пізніше або оберіть схожий нижче.
          </Alert>
        )}
      </Stack>
    </Paper>
  );
}

function SimilarProducts({ product }: { product: Product }) {
  const { data } = useGetProductsQuery({
    categoryId: product.category.id,
    limit: SIMILAR_PRODUCTS_LIMIT + 1,
  });
  const items = (data?.items ?? [])
    .filter((p) => p.id !== product.id)
    .slice(0, SIMILAR_PRODUCTS_LIMIT);
  if (!items.length) return null;
  return (
    <Box sx={{ mt: 6 }}>
      <Typography variant="h4" sx={{ mb: 2 }}>
        Схожі товари
      </Typography>
      <ProductGrid products={items} />
    </Box>
  );
}

function ProductSkeleton() {
  return (
    <Grid container spacing={4}>
      <Grid size={{ xs: 12, md: 5 }}>
        <Skeleton variant="rounded" sx={{ aspectRatio: '1', height: 'auto' }} />
      </Grid>
      <Grid size={{ xs: 12, md: 4 }}>
        <Skeleton height={48} />
        <Skeleton width="40%" />
        <Skeleton variant="rounded" height={160} sx={{ mt: 2 }} />
      </Grid>
      <Grid size={{ xs: 12, md: 3 }}>
        <Skeleton variant="rounded" height={280} />
      </Grid>
    </Grid>
  );
}

export function ProductPage() {
  const { id = '' } = useParams();
  const { data: product, isLoading, error, refetch } = useGetProductQuery(id);
  useDocumentTitle(product?.name);

  if (isLoading) return <ProductSkeleton />;
  if (getErrorStatus(error) === 404 || getErrorStatus(error) === 400) {
    return (
      <EmptyState
        icon={<SearchOffIcon />}
        title="Товар не знайдено"
        description="Можливо, його зняли з продажу."
        action={
          <Button variant="contained" href={ROUTES.catalog}>
            До каталогу
          </Button>
        }
      />
    );
  }
  if (error || !product)
    return <ErrorState error={error} onRetry={() => void refetch()} />;

  return (
    <>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link href={ROUTES.home} underline="hover" color="inherit">
          Головна
        </Link>
        <Link
          href={catalogUrl(product.category.id)}
          underline="hover"
          color="inherit"
        >
          {product.category.name}
        </Link>
        <Typography color="text.primary" noWrap sx={{ maxWidth: 320 }}>
          {product.name}
        </Typography>
      </Breadcrumbs>

      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: '#fff' }}>
            <Box
              component="img"
              src={productImage(product.imageUrl)}
              alt={product.name}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src =
                  PRODUCT_IMAGE_PLACEHOLDER;
              }}
              sx={{
                width: '100%',
                aspectRatio: '1',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Stack spacing={2}>
            <Typography variant="h3" component="h1">
              {product.name}
            </Typography>
            <Stack direction="row" spacing={1}>
              <Chip
                label={product.category.name}
                size="small"
                component={LinkBehavior}
                href={catalogUrl(product.category.id)}
                clickable
              />
              <Chip
                label={`Код: ${product.id.slice(0, 8).toUpperCase()}`}
                size="small"
                variant="outlined"
              />
            </Stack>
            <Divider />
            <Typography variant="h5">Опис</Typography>
            <Typography color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
              {product.description}
            </Typography>
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <BuyBox product={product} />
        </Grid>
      </Grid>

      <SimilarProducts product={product} />
    </>
  );
}
