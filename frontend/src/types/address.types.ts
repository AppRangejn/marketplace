export interface Address {
  id: string;
  label: string | null;
  recipientName: string;
  phone: string;
  city: string;
  addressLine: string;
  postalCode: string | null;
  isDefault: boolean;
  createdAt: string;
}

export interface AddressInput {
  label?: string;
  recipientName: string;
  phone: string;
  city: string;
  addressLine: string;
  postalCode?: string;
  isDefault?: boolean;
}
