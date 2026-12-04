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
import { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { CartSummary } from '../../components/cart/CartSummary';
import { ErrorState } from '../../components/common/ErrorState';
import { PageLoader } from '../../components/common/PageLoader';
import { CheckoutForm } from '../../components/forms/CheckoutForm';
import { MAX_ADDRESSES } from '../../constants/address.constants';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useNotify } from '../../hooks/useNotify';
import { useAppSelector } from '../../hooks/store.hooks';
import { selectIsMergingGuestCart } from '../../store/slice/guestCart.slice';
import {
  useCreateAddressMutation,
  useGetAddressesQuery,
} from '../../store/api/addressesApi';
import { useGetCartQuery } from '../../store/api/cartApi';
import { useCheckoutMutation } from '../../store/api/ordersApi';
import type { StockShortage } from '../../types';
import {
  getErrorBody,
  getErrorMessage,
  getErrorStatus,
  getStockShortages,
  type RequestError,
} from '../../utils/errors';
import { formatPrice } from '../../utils/format';
import { createIdempotencyKey } from '../../utils/idempotency';
import { productImage } from '../../utils/image';
import {
  buildShippingAddress,
  fromAddress,
  sameAddress,
  toAddressInput,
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

function isPriceChanged(error: RequestError): boolean {
  const details = getErrorBody(error)?.details as
    { reason?: string } | undefined;
  return details?.reason === 'price_changed';
}

export function CheckoutPage() {
  useDocumentTitle('Оформлення замовлення');
  const { user } = useAuth();
  const { data: cart, isLoading, error, refetch } = useGetCartQuery();
  const merging = useAppSelector(selectIsMergingGuestCart);
  const addresses = useGetAddressesQuery();
  const [createAddress] = useCreateAddressMutation();
  const [checkout] = useCheckoutMutation();
  const idempotencyKey = useRef(createIdempotencyKey());
  const [checkoutError, setCheckoutError] = useState<RequestError>(null);
  const navigate = useNavigate();
  const notify = useNotify();
  const [placed, setPlaced] = useState(false);

  if (isLoading || addresses.isLoading || merging) return <PageLoader />;
  if (error || !cart)
    return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (cart.items.length === 0 && !placed)
    return <Navigate to={ROUTES.cart} replace />;

  const shortages = getStockShortages(checkoutError);
  const defaultAddress = addresses.data?.find((a) => a.isDefault);
  const hasUnavailable = cart.items.some((i) => !i.isAvailable);

  const handleSubmit = async (
    values: CheckoutFormValues,
    helpers: FormikHelpers<CheckoutFormValues>,
  ) => {
    setCheckoutError(null);
    const result = await checkout({
      idempotencyKey: idempotencyKey.current,
      shippingAddress: buildShippingAddress(values),
      comment: values.comment.trim() || undefined,
      expectedTotal: Math.round(cart.totalAmount * 100) / 100,
    });
    if ('error' in result) {
      setCheckoutError(result.error);
      if (getErrorStatus(result.error) === 409) void refetch();
      helpers.setSubmitting(false);
      return;
    }
    setPlaced(true);
    const saved = addresses.data ?? [];
    if (
      values.saveAddress &&
      saved.length < MAX_ADDRESSES &&
      !saved.some((a) => sameAddress(a, values))
    ) {
      void createAddress(toAddressInput(values));
    }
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
            addresses={addresses.data}
            initialValues={
              defaultAddress
                ? fromAddress(defaultAddress)
                : { fullName: user?.name ?? '', saveAddress: true }
            }
            disabled={hasUnavailable}
            alert={
              checkoutError ? (
                shortages.length ? (
                  <ShortageAlert shortages={shortages} />
                ) : isPriceChanged(checkoutError) ? (
                  <Alert severity="warning">
                    Ціни на деякі товари змінились. Ми оновили суму замовлення,
                    перевірте її і підтвердьте ще раз.
                  </Alert>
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
