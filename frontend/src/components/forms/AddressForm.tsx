import { Checkbox, FormControlLabel, Grid } from '@mui/material';
import { Field, Form, Formik } from 'formik';
import { addressSchema, type AddressFormValues } from '../../validation';
import { FormikTextField } from './FormikTextField';
import type { FormSubmitHandler } from './form.types';

export interface AddressFormProps {
  formId: string;
  onSubmit: FormSubmitHandler<AddressFormValues>;
  initialValues?: Partial<AddressFormValues>;
}

const DEFAULTS: AddressFormValues = {
  label: '',
  fullName: '',
  phone: '+380',
  city: '',
  address: '',
  isDefault: false,
};

export function AddressForm({
  formId,
  onSubmit,
  initialValues,
}: AddressFormProps) {
  return (
    <Formik<AddressFormValues>
      initialValues={{ ...DEFAULTS, ...initialValues }}
      validationSchema={addressSchema}
      onSubmit={onSubmit}
    >
      <Form id={formId} noValidate>
        <Grid container spacing={2} sx={{ pt: 1 }}>
          <Grid size={12}>
            <FormikTextField
              name="label"
              label="Назва (необовʼязково)"
              placeholder="Дім, робота…"
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormikTextField
              name="fullName"
              label="Прізвище та імʼя"
              autoComplete="name"
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormikTextField
              name="phone"
              label="Телефон"
              type="tel"
              autoComplete="tel"
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormikTextField
              name="city"
              label="Місто"
              autoComplete="address-level2"
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 8 }}>
            <FormikTextField
              name="address"
              label="Вулиця, будинок, квартира або відділення"
              autoComplete="street-address"
              fullWidth
            />
          </Grid>
          <Grid size={12}>
            <Field name="isDefault">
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
                  label="Основна адреса"
                />
              )}
            </Field>
          </Grid>
        </Grid>
      </Form>
    </Formik>
  );
}
