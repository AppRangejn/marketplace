import type { Address } from '../../../generated/prisma/client.js';

export class AddressResponseDto {
  id: string;
  label: string | null;
  recipientName: string;
  phone: string;
  city: string;
  addressLine: string;
  postalCode: string | null;
  isDefault: boolean;
  createdAt: Date;

  static from(a: Address): AddressResponseDto {
    return {
      id: a.id,
      label: a.label,
      recipientName: a.recipientName,
      phone: a.phone,
      city: a.city,
      addressLine: a.addressLine,
      postalCode: a.postalCode,
      isDefault: a.isDefault,
      createdAt: a.createdAt,
    };
  }
}
