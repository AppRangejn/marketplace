import * as yup from 'yup';
import type { Address, AddressInput } from '../types';
import {
  addressLineField,
  cityField,
  fullNameField,
  normalizePhone,
  phoneField,
} from './checkout.schema';
import { MSG } from './messages';

export interface AddressFormValues {
  label: string;
  fullName: string;
  phone: string;
  city: string;
  address: string;
  isDefault: boolean;
}

export const addressSchema: yup.ObjectSchema<AddressFormValues> = yup.object({
  label: yup.string().trim().max(50, MSG.max(50)).default(''),
  fullName: fullNameField,
  phone: phoneField,
  city: cityField,
  address: addressLineField,
  isDefault: yup.boolean().default(false),
});

export const toAddressInput = (v: {
  fullName: string;
  phone: string;
  city: string;
  address: string;
  label?: string;
  isDefault?: boolean;
}): AddressInput => ({
  recipientName: v.fullName.trim(),
  phone: normalizePhone(v.phone),
  city: v.city.trim(),
  addressLine: v.address.trim(),
  label: v.label?.trim() ?? undefined,
  isDefault: v.isDefault,
});

const FORM_FIELDS: Record<string, keyof AddressFormValues> = {
  recipientName: 'fullName',
  addressLine: 'address',
};

export const toFormErrors = (errors: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(errors).map(([field, message]) => [
      FORM_FIELDS[field] ?? field,
      message,
    ]),
  );

export const fromAddress = (a: Address) => ({
  fullName: a.recipientName,
  phone: a.phone,
  city: a.city,
  address: a.addressLine,
});

export const sameAddress = (
  a: Address,
  v: { fullName: string; phone: string; city: string; address: string },
) => {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  return (
    norm(a.recipientName) === norm(v.fullName) &&
    normalizePhone(a.phone) === normalizePhone(v.phone) &&
    norm(a.city) === norm(v.city) &&
    norm(a.addressLine) === norm(v.address)
  );
};
