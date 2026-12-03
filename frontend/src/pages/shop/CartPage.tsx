import DeleteSweepOutlinedIcon from '@mui/icons-material/DeleteSweepOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import {
  Alert,
  Button,
  Grid,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { CartItemRow } from '../../components/cart/CartItemRow';
import { CartSummary } from '../../components/cart/CartSummary';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ROUTES } from '../../constants/routes';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useNotify } from '../../hooks/useNotify';
import {
  useClearCartMutation,
  useGetCartQuery,
  useRemoveCartItemMutation,
  useUpdateCartItemMutation,
} from '../../store/api/cartApi';

export function CartPage() {
  useDocumentTitle('Кошик');
  const { data: cart, isLoading, error, refetch } = useGetCartQuery();
  const [updateItem] = useUpdateCartItemMutation();
  const [removeItem] = useRemoveCartItemMutation();
  const [clearCart, { isLoading: clearing }] = useClearCartMutation();
  const [confirmClear, setConfirmClear] = useState(false);
  const notify = useNotify();

  if (isLoading) {
    return (
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={120} sx={{ mb: 2 }} />
          ))}
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Skeleton variant="rounded" height={260} />
        </Grid>
      </Grid>
    );
  }
  if (error || !cart)
    return <ErrorState error={error} onRetry={() => void refetch()} />;

  if (cart.items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingCartOutlinedIcon />}
        title="Кошик порожній"
        description="Додайте товари з каталогу — вони зʼявляться тут."
        action={
          <Button variant="contained" href={ROUTES.catalog}>
            До каталогу
          </Button>
        }
      />
    );
  }

  const unavailable = cart.items.filter((i) => !i.isAvailable);

  return (
    <>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}
      >
        <Typography variant="h3" component="h1">
          Кошик
        </Typography>
        <Button
          color="error"
          startIcon={<DeleteSweepOutlinedIcon />}
          onClick={() => setConfirmClear(true)}
        >
          Очистити
        </Button>
      </Stack>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          {unavailable.length > 0 && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Деякі товари недоступні в потрібній кількості. Зменште кількість
              або видаліть їх, щоб оформити замовлення.
            </Alert>
          )}
          <Paper variant="outlined">
            {cart.items.map((item) => (
              <CartItemRow
                key={item.productId}
                item={item}
                onQuantityChange={(productId, quantity) =>
                  void updateItem({ productId, quantity })
                }
                onRemove={(productId) =>
                  void removeItem(productId).then((r) => {
                    if (!('error' in r))
                      notify.info('Товар видалено з кошика', item.name);
                  })
                }
              />
            ))}
          </Paper>
          <Button href={ROUTES.catalog} sx={{ mt: 2 }}>
            ← Продовжити покупки
          </Button>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <CartSummary
            totalQuantity={cart.totalQuantity}
            totalAmount={cart.totalAmount}
            action={
              <Button
                fullWidth
                variant="contained"
                size="large"
                href={ROUTES.checkout}
                disabled={unavailable.length > 0}
              >
                Оформити замовлення
              </Button>
            }
          />
        </Grid>
      </Grid>

      <ConfirmDialog
        open={confirmClear}
        title="Очистити кошик?"
        description={`Буде видалено ${cart.items.length} позицій. Цю дію не можна скасувати.`}
        confirmLabel="Очистити"
        destructive
        loading={clearing}
        onClose={() => setConfirmClear(false)}
        onConfirm={async () => {
          const result = await clearCart();
          setConfirmClear(false);
          if (!('error' in result)) notify.success('Кошик очищено');
        }}
      />
    </>
  );
}
