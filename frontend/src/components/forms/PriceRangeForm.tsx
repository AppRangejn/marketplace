import { Button, Stack, Typography } from '@mui/material';
import { Form, Formik } from 'formik';
import { priceRangeSchema, type PriceRangeValues } from '../../validation';
import { FormikTextField } from './FormikTextField';

interface PriceRangeFormProps {
  minPrice?: number;
  maxPrice?: number;
  onApply: (range: { minPrice?: number; maxPrice?: number }) => void;
}

const toOptional = (v: number | '') => (v === '' ? undefined : Number(v));

export function PriceRangeForm({
  minPrice,
  maxPrice,
  onApply,
}: PriceRangeFormProps) {
  return (
    <Formik<PriceRangeValues>
      initialValues={{ minPrice: minPrice ?? '', maxPrice: maxPrice ?? '' }}
      enableReinitialize
      validationSchema={priceRangeSchema}
      onSubmit={(v) =>
        onApply({
          minPrice: toOptional(v.minPrice),
          maxPrice: toOptional(v.maxPrice),
        })
      }
    >
      <Form noValidate>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
          <FormikTextField
            name="minPrice"
            type="number"
            placeholder="від"
            slotProps={{ htmlInput: { min: 0, 'aria-label': 'Ціна від' } }}
          />
          <Typography sx={{ pt: 1 }}>—</Typography>
          <FormikTextField
            name="maxPrice"
            type="number"
            placeholder="до"
            slotProps={{ htmlInput: { min: 0, 'aria-label': 'Ціна до' } }}
          />
          <Button
            type="submit"
            variant="outlined"
            sx={{ minWidth: 48, height: 40 }}
          >
            OK
          </Button>
        </Stack>
      </Form>
    </Formik>
  );
}
