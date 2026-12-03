import * as yup from 'yup';
import type { OrderStatus } from '../types';
import { MSG } from './messages';

export interface OrderStatusFormValues {
  status: OrderStatus | '';
  reason: string;
}

export const orderStatusSchema = yup.object({
  status: yup.string().required('Оберіть новий статус'),
  reason: yup
    .string()
    .trim()
    .max(300, MSG.max(300))
    .when('status', {
      is: 'CANCELLED',
      then: (s) => s.required('Вкажіть причину скасування'),
    }),
});

export interface CancelOrderFormValues {
  reason: string;
}

export const cancelOrderSchema: yup.ObjectSchema<CancelOrderFormValues> =
  yup.object({
    reason: yup.string().trim().max(300, MSG.max(300)).default(''),
  });
