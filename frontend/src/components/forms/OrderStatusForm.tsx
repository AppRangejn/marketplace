import { Button, MenuItem, Stack } from '@mui/material';
import { Form, Formik } from 'formik';
import { ORDER_STATUS_LABELS } from '../../constants/order.constants';
import type { OrderStatus } from '../../types';
import {
  orderStatusSchema,
  type OrderStatusFormValues,
} from '../../validation';
import { FormikTextField } from './FormikTextField';
import type { FormSubmitHandler } from './form.types';

export interface OrderStatusFormProps {
  allowedStatuses: OrderStatus[];
  onSubmit: FormSubmitHandler<OrderStatusFormValues>;
}

export function OrderStatusForm({
  allowedStatuses,
  onSubmit,
}: OrderStatusFormProps) {
  return (
    <Formik<OrderStatusFormValues>
      initialValues={{ status: allowedStatuses[0] ?? '', reason: '' }}
      validationSchema={orderStatusSchema}
      onSubmit={onSubmit}
      enableReinitialize
    >
      {({ isSubmitting, values }) => (
        <Form noValidate>
          <Stack spacing={2}>
            <FormikTextField name="status" label="Новий статус" select>
              {allowedStatuses.map((s) => (
                <MenuItem key={s} value={s}>
                  {ORDER_STATUS_LABELS[s]}
                </MenuItem>
              ))}
            </FormikTextField>
            <FormikTextField
              name="reason"
              label={
                values.status === 'CANCELLED'
                  ? 'Причина скасування'
                  : 'Коментар (напр. номер ТТН)'
              }
              multiline
              minRows={2}
            />
            <Button
              type="submit"
              variant="contained"
              color={values.status === 'CANCELLED' ? 'error' : 'primary'}
              loading={isSubmitting}
            >
              Змінити статус
            </Button>
          </Stack>
        </Form>
      )}
    </Formik>
  );
}
