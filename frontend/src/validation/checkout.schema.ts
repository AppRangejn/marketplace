import * as yup from 'yup';
import { MSG } from './messages';

export type PaymentMethod = 'card';

export interface CheckoutFormValues {
  fullName: string;
  phone: string;
  city: string;
  address: string;
  comment: string;
  paymentMethod: PaymentMethod;
}

export const UA_PHONE_PATTERN = /^\+?380\d{9}$/;
export const normalizePhone = (phone: string) => phone.replace(/[\s\-()]/g, '');

export const checkoutSchema: yup.ObjectSchema<CheckoutFormValues> = yup.object({
  fullName: yup
    .string()
    .trim()
    .required(MSG.required)
    .min(2, MSG.min(2))
    .max(60, MSG.max(60)),
  phone: yup
    .string()
    .required(MSG.required)
    .test('ua-phone', 'Формат: +380XXXXXXXXX', (v) =>
      UA_PHONE_PATTERN.test(normalizePhone(v ?? '')),
    ),
  city: yup
    .string()
    .trim()
    .required(MSG.required)
    .min(2, MSG.min(2))
    .max(50, MSG.max(50)),
  address: yup
    .string()
    .trim()
    .required(MSG.required)
    .min(5, MSG.min(5))
    .max(150, MSG.max(150)),
  comment: yup.string().trim().max(500, MSG.max(500)).default(''),
  paymentMethod: yup
    .mixed<PaymentMethod>()
    .oneOf(['card'])
    .required(MSG.required),
});

export const buildShippingAddress = (v: CheckoutFormValues) =>
  [
    v.fullName.trim(),
    normalizePhone(v.phone),
    v.city.trim(),
    v.address.trim(),
  ].join(', ');
