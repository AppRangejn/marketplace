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
import { useNavigate } from 'react-router';
import { CartItemRow } from '../../components/cart/CartItemRow';
import { CartSummary } from '../../components/cart/CartSummary';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ROUTES } from '../../constants/routes';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useNotify } from '../../hooks/useNotify';
import { useCartState } from '../../hooks/useCartState';

export function CartPage() {
  useDocumentTitle('Кошик');
  const {
    cart,
    isGuest,
    isLoading,
    error,
    refetch,
    isClearing,
    setQuantity,
    remove,
    clear,
  } = useCartState();
  const [confirmClear, setConfirmClear] = useState(false);
  const notify = useNotify();
  const navigate = useNavigate();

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
  if (error || !cart) return <ErrorState error={error} onRetry={refetch} />;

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
                onQuantityChange={setQuantity}
                onRemove={(productId) =>
                  void remove(productId).then((ok) => {
                    if (ok) notify.info('Товар видалено з кошика', item.name);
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
              <Stack spacing={1.5}>
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  disabled={unavailable.length > 0}
                  onClick={() =>
                    isGuest
                      ? navigate(ROUTES.login, {
                          state: {
                            from: { pathname: ROUTES.checkout, search: '' },
                          },
                        })
                      : navigate(ROUTES.checkout)
                  }
                >
                  Оформити замовлення
                </Button>
                {isGuest && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ textAlign: 'center' }}
                  >
                    Увійдіть або зареєструйтесь — товари з кошика збережуться.
                  </Typography>
                )}
              </Stack>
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
        loading={isClearing}
        onClose={() => setConfirmClear(false)}
        onConfirm={async () => {
          const ok = await clear();
          setConfirmClear(false);
          if (ok) notify.success('Кошик очищено');
        }}
      />
    </>
  );
}
