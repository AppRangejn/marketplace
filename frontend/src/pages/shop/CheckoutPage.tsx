import {
  Alert,
  AlertTitle,
  Avatar,
  Box,
  Grid,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Typography,
} from '@mui/material';
import type { FormikHelpers } from 'formik';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { CartSummary } from '../../components/cart/CartSummary';
import { ErrorState } from '../../components/common/ErrorState';
import { PageLoader } from '../../components/common/PageLoader';
import { CheckoutForm } from '../../components/forms/CheckoutForm';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useNotify } from '../../hooks/useNotify';
import { useGetCartQuery } from '../../store/api/cartApi';
import { useCheckoutMutation } from '../../store/api/ordersApi';
import type { StockShortage } from '../../types';
import {
  getErrorMessage,
  getErrorStatus,
  getStockShortages,
  type RequestError,
} from '../../utils/errors';
import { formatPrice } from '../../utils/format';
import { productImage } from '../../utils/image';
import {
  buildShippingAddress,
  type CheckoutFormValues,
} from '../../validation';

export interface CheckoutSuccessState {
  justPlaced: true;
}

function ShortageAlert({ shortages }: { shortages: StockShortage[] }) {
  return (
    <Alert severity="warning">
      <AlertTitle>Не вистачає товару на складі</AlertTitle>
      Поки ви оформлювали замовлення, залишки змінилися:
      <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>
        {shortages.map((s) => (
          <li key={s.productId}>
            <b>{s.name ?? 'Товар'}</b>:{' '}
            {!s.isActive
              ? 'знято з продажу'
              : `замовлено ${s.requested}, доступно ${s.available}`}
          </li>
        ))}
      </ul>
      Кошик оновлено — поверніться до нього, щоб змінити кількість.
    </Alert>
  );
}

export function CheckoutPage() {
  useDocumentTitle('Оформлення замовлення');
  const { user } = useAuth();
  const { data: cart, isLoading, error, refetch } = useGetCartQuery();
  const [checkout] = useCheckoutMutation();
  const [checkoutError, setCheckoutError] = useState<RequestError>(null);
  const navigate = useNavigate();
  const notify = useNotify();
  const [placed, setPlaced] = useState(false);

  if (isLoading) return <PageLoader />;
  if (error || !cart)
    return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (cart.items.length === 0 && !placed)
    return <Navigate to={ROUTES.cart} replace />;

  const shortages = getStockShortages(checkoutError);
  const hasUnavailable = cart.items.some((i) => !i.isAvailable);

  const handleSubmit = async (
    values: CheckoutFormValues,
    helpers: FormikHelpers<CheckoutFormValues>,
  ) => {
    setCheckoutError(null);
    const result = await checkout({
      shippingAddress: buildShippingAddress(values),
      comment: values.comment.trim() || undefined,
    });
    if ('error' in result) {
      setCheckoutError(result.error);
      if (getErrorStatus(result.error) === 409) void refetch();
      helpers.setSubmitting(false);
      return;
    }
    setPlaced(true);
    notify.success(
      'Замовлення оформлено',
      'Оплата обробляється — статус оновиться автоматично.',
    );
    navigate(ROUTES.accountOrder(result.data.id), {
      replace: true,
      state: { justPlaced: true } satisfies CheckoutSuccessState,
    });
  };

  return (
    <>
      <Typography variant="h3" component="h1" sx={{ mb: 2.5 }}>
        Оформлення замовлення
      </Typography>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <CheckoutForm
            onSubmit={handleSubmit}
            totalAmount={cart.totalAmount}
            initialValues={{ fullName: user?.name ?? '' }}
            disabled={hasUnavailable}
            alert={
              checkoutError ? (
                shortages.length ? (
                  <ShortageAlert shortages={shortages} />
                ) : (
                  <Alert severity="error">
                    {getErrorMessage(checkoutError)}
                  </Alert>
                )
              ) : hasUnavailable ? (
                <Alert severity="warning">
                  У кошику є недоступні товари — змініть кількість у кошику.
                </Alert>
              ) : null
            }
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <CartSummary
            totalQuantity={cart.totalQuantity}
            totalAmount={cart.totalAmount}
          >
            <List
              dense
              disablePadding
              sx={{ mb: 2, maxHeight: 320, overflow: 'auto' }}
            >
              {cart.items.map((item) => (
                <ListItem key={item.productId} disableGutters>
                  <ListItemAvatar>
                    <Avatar
                      variant="rounded"
                      src={productImage(item.imageUrl)}
                      alt={item.name}
                    />
                  </ListItemAvatar>
                  <ListItemText
                    primary={item.name}
                    secondary={`${item.quantity} × ${formatPrice(item.price)}`}
                    slotProps={{ primary: { noWrap: true } }}
                  />
                  <Box sx={{ whiteSpace: 'nowrap', pl: 1, fontWeight: 600 }}>
                    {formatPrice(item.lineTotal)}
                  </Box>
                </ListItem>
              ))}
            </List>
          </CartSummary>
        </Grid>
      </Grid>
    </>
  );
}
