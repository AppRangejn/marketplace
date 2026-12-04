import CreditCardIcon from '@mui/icons-material/CreditCard';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Grid,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Field, Form, Formik, useFormikContext } from 'formik';
import type { ReactNode } from 'react';
import { MAX_ADDRESSES } from '../../constants/address.constants';
import type { Address } from '../../types';
import { formatPrice } from '../../utils/format';
import {
  checkoutSchema,
  fromAddress,
  sameAddress,
  type CheckoutFormValues,
} from '../../validation';
import { FormikTextField } from './FormikTextField';
import type { FormSubmitHandler } from './form.types';

export interface CheckoutFormProps {
  onSubmit: FormSubmitHandler<CheckoutFormValues>;
  totalAmount: number;
  initialValues?: Partial<CheckoutFormValues>;
  disabled?: boolean;
  alert?: ReactNode;
  addresses?: Address[];
}

const DEFAULTS: CheckoutFormValues = {
  fullName: '',
  phone: '+380',
  city: '',
  address: '',
  comment: '',
  paymentMethod: 'card',
  saveAddress: false,
};

const NEW_ADDRESS = 'new';

function SavedAddressPicker({ addresses }: { addresses: Address[] }) {
  const { values, setValues } = useFormikContext<CheckoutFormValues>();
  const matched = addresses.find((a) => sameAddress(a, values));

  return (
    <Stack spacing={1.5} sx={{ mb: 2.5 }}>
      {addresses.length > 0 && (
        <TextField
          select
          id="savedAddress"
          label="Збережена адреса"
          value={matched?.id ?? NEW_ADDRESS}
          onChange={(e) => {
            const address = addresses.find((a) => a.id === e.target.value);
            void setValues(
              address
                ? { ...values, ...fromAddress(address), saveAddress: false }
                : { ...values, city: '', address: '' },
            );
          }}
        >
          {addresses.map((a) => (
            <MenuItem key={a.id} value={a.id}>
              {a.label ? `${a.label}: ` : ''}
              {a.city}, {a.addressLine}
            </MenuItem>
          ))}
          <MenuItem value={NEW_ADDRESS}>Нова адреса</MenuItem>
        </TextField>
      )}
      {!matched && addresses.length < MAX_ADDRESSES && (
        <Field name="saveAddress">
          {({
            field,
          }: {
            field: { value: boolean; onChange: () => void; name: string };
          }) => (
            <FormControlLabel
              control={
                <Checkbox
                  name={field.name}
                  checked={field.value}
                  onChange={field.onChange}
                />
              }
              label="Зберегти адресу для наступних замовлень"
            />
          )}
        </Field>
      )}
    </Stack>
  );
}

function Section({
  step,
  title,
  children,
}: {
  step: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <Paper variant="outlined" sx={{ p: 3 }}>
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: 'center', mb: 2.5 }}
      >
        <Box
          sx={{
            width: 28,
            height: 28,
            borderRadius: '50%',
            bgcolor: 'primary.main',
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            fontWeight: 700,
          }}
        >
          {step}
        </Box>
        <Typography variant="h5">{title}</Typography>
      </Stack>
      {children}
    </Paper>
  );
}

export function CheckoutForm({
  onSubmit,
  totalAmount,
  initialValues,
  disabled,
  alert,
  addresses,
}: CheckoutFormProps) {
  return (
    <Formik<CheckoutFormValues>
      initialValues={{ ...DEFAULTS, ...initialValues }}
      validationSchema={checkoutSchema}
      onSubmit={onSubmit}
    >
      {({ isSubmitting }) => (
        <Form noValidate>
          <Stack spacing={2}>
            <Section step={1} title="Контактні дані">
              {addresses && <SavedAddressPicker addresses={addresses} />}
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormikTextField
                    name="fullName"
                    label="Прізвище та імʼя"
                    autoComplete="name"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormikTextField
                    name="phone"
                    label="Телефон"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+380XXXXXXXXX"
                  />
                </Grid>
              </Grid>
            </Section>

            <Section step={2} title="Доставка">
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <FormikTextField
                    name="city"
                    label="Місто"
                    autoComplete="address-level2"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 8 }}>
                  <FormikTextField
                    name="address"
                    label="Вулиця, будинок, квартира або відділення"
                    autoComplete="street-address"
                  />
                </Grid>
                <Grid size={12}>
                  <FormikTextField
                    name="comment"
                    label="Коментар до замовлення"
                    multiline
                    minRows={2}
                  />
                </Grid>
              </Grid>
            </Section>

            <Section step={3} title="Оплата">
              <Field name="paymentMethod">
                {({
                  field,
                }: {
                  field: { value: string; onChange: () => void; name: string };
                }) => (
                  <RadioGroup {...field}>
                    <FormControlLabel
                      value="card"
                      control={<Radio />}
                      label={
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ alignItems: 'center' }}
                        >
                          <CreditCardIcon fontSize="small" />
                          <span>Карткою онлайн</span>
                        </Stack>
                      }
                    />
                  </RadioGroup>
                )}
              </Field>
              <Alert severity="info" icon={<LockOutlinedIcon />} sx={{ mt: 1 }}>
                Оплата обробляється одразу після підтвердження замовлення.
                Статус оновиться на сторінці замовлення автоматично.
              </Alert>
            </Section>

            {alert}

            <Button
              type="submit"
              variant="contained"
              size="large"
              loading={isSubmitting}
              disabled={disabled}
              sx={{ alignSelf: { sm: 'flex-end' }, minWidth: 280 }}
            >
              Підтвердити замовлення · {formatPrice(totalAmount)}
            </Button>
          </Stack>
        </Form>
      )}
    </Formik>
  );
}
