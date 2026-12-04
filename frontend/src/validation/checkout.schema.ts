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
  saveAddress: boolean;
}

export const UA_PHONE_PATTERN = /^\+?380\d{9}$/;
export const normalizePhone = (phone: string) => phone.replace(/[\s\-()]/g, '');

export const fullNameField = yup
  .string()
  .trim()
  .required(MSG.required)
  .min(2, MSG.min(2))
  .max(60, MSG.max(60));

export const phoneField = yup
  .string()
  .required(MSG.required)
  .test('ua-phone', 'Формат: +380XXXXXXXXX', (v) =>
    UA_PHONE_PATTERN.test(normalizePhone(v ?? '')),
  );

export const cityField = yup
  .string()
  .trim()
  .required(MSG.required)
  .min(2, MSG.min(2))
  .max(50, MSG.max(50));

export const addressLineField = yup
  .string()
  .trim()
  .required(MSG.required)
  .min(5, MSG.min(5))
  .max(150, MSG.max(150));

export const checkoutSchema: yup.ObjectSchema<CheckoutFormValues> = yup.object({
  fullName: fullNameField,
  phone: phoneField,
  city: cityField,
  address: addressLineField,
  comment: yup.string().trim().max(500, MSG.max(500)).default(''),
  paymentMethod: yup
    .mixed<PaymentMethod>()
    .oneOf(['card'])
    .required(MSG.required),
  saveAddress: yup.boolean().default(false),
});

export const buildShippingAddress = (v: CheckoutFormValues) =>
  [
    v.fullName.trim(),
    normalizePhone(v.phone),
    v.city.trim(),
    v.address.trim(),
  ].join(', ');
