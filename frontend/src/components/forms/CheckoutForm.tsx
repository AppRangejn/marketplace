import CreditCardIcon from '@mui/icons-material/CreditCard';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  Grid,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  Typography,
} from '@mui/material';
import { Field, Form, Formik } from 'formik';
import type { ReactNode } from 'react';
import { formatPrice } from '../../utils/format';
import { checkoutSchema, type CheckoutFormValues } from '../../validation';
import { FormikTextField } from './FormikTextField';
import type { FormSubmitHandler } from './form.types';

export interface CheckoutFormProps {
  onSubmit: FormSubmitHandler<CheckoutFormValues>;
  totalAmount: number;
  initialValues?: Partial<CheckoutFormValues>;
  disabled?: boolean;
  alert?: ReactNode;
}

const DEFAULTS: CheckoutFormValues = {
  fullName: '',
  phone: '+380',
  city: '',
  address: '',
  comment: '',
  paymentMethod: 'card',
};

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
