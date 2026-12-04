import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import type { FormikHelpers } from 'formik';
import { useState } from 'react';
import { useNotify } from '../../hooks/useNotify';
import {
  useCreateAddressMutation,
  useUpdateAddressMutation,
} from '../../store/api/addressesApi';
import type { Address } from '../../types';
import { getErrorMessage, getFieldErrors } from '../../utils/errors';
import {
  fromAddress,
  toAddressInput,
  toFormErrors,
  type AddressFormValues,
} from '../../validation';
import { AddressForm } from '../forms/AddressForm';

const FORM_ID = 'address-form';

export interface AddressFormDialogProps {
  open: boolean;
  address: Address | null;
  onClose: () => void;
}

export function AddressFormDialog({
  open,
  address,
  onClose,
}: AddressFormDialogProps) {
  const [createAddress] = useCreateAddressMutation();
  const [updateAddress] = useUpdateAddressMutation();
  const notify = useNotify();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (
    values: AddressFormValues,
    helpers: FormikHelpers<AddressFormValues>,
  ) => {
    const input = toAddressInput(values);
    setSubmitting(true);
    const result = address
      ? await updateAddress({ id: address.id, ...input })
      : await createAddress(input);
    setSubmitting(false);
    if ('error' in result) {
      const fieldErrors = toFormErrors(getFieldErrors(result.error));
      if (Object.keys(fieldErrors).length) helpers.setErrors(fieldErrors);
      else
        notify.error(
          'Не вдалося зберегти адресу',
          getErrorMessage(result.error),
        );
      return;
    }
    notify.success(address ? 'Адресу оновлено' : 'Адресу додано');
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      fullWidth
      maxWidth="sm"
    >
      <DialogTitle>
        {address ? 'Редагування адреси' : 'Нова адреса'}
      </DialogTitle>
      <DialogContent>
        <AddressForm
          key={address?.id ?? 'new'}
          formId={FORM_ID}
          initialValues={
            address
              ? {
                  ...fromAddress(address),
                  label: address.label ?? '',
                  isDefault: address.isDefault,
                }
              : undefined
          }
          onSubmit={handleSubmit}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={submitting}>
          Скасувати
        </Button>
        <Button
          type="submit"
          form={FORM_ID}
          variant="contained"
          loading={submitting}
        >
          {address ? 'Зберегти' : 'Додати'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
