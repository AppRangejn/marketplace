import AddIcon from '@mui/icons-material/Add';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import {
  Button,
  Chip,
  Grid,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { AddressFormDialog } from '../../components/account/AddressFormDialog';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useNotify } from '../../hooks/useNotify';
import {
  useDeleteAddressMutation,
  useGetAddressesQuery,
  useUpdateAddressMutation,
} from '../../store/api/addressesApi';
import { MAX_ADDRESSES } from '../../constants/address.constants';
import type { Address } from '../../types';

export function AddressesPage() {
  useDocumentTitle('Мої адреси');
  const { data, isLoading, error, refetch } = useGetAddressesQuery();
  const [updateAddress] = useUpdateAddressMutation();
  const [deleteAddress, { isLoading: deleting }] = useDeleteAddressMutation();
  const [editing, setEditing] = useState<Address | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Address | null>(null);
  const notify = useNotify();

  const openForm = (address: Address | null) => {
    setEditing(address);
    setFormOpen(true);
  };
  const canAdd = (data?.length ?? 0) < MAX_ADDRESSES;

  return (
    <>
      <PageHeader
        title="Мої адреси"
        subtitle="Підставляються автоматично під час оформлення замовлення"
        actions={
          data?.length ? (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => openForm(null)}
              disabled={!canAdd}
            >
              Додати адресу
            </Button>
          ) : undefined
        }
      />
      {isLoading ? (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={110} />
          <Skeleton variant="rounded" height={110} />
        </Stack>
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data?.length ? (
        <EmptyState
          icon={<PlaceOutlinedIcon />}
          title="Збережених адрес поки немає"
          description="Додайте адресу зараз або поставте галочку «Зберегти адресу» під час оформлення."
          action={
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => openForm(null)}
            >
              Додати адресу
            </Button>
          }
        />
      ) : (
        <Grid container spacing={2}>
          {data.map((a) => (
            <Grid key={a.id} size={{ xs: 12, sm: 6 }}>
              <Paper variant="outlined" sx={{ p: 2.5, height: '100%' }}>
                <Stack spacing={1} sx={{ height: '100%' }}>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: 'center' }}
                  >
                    <Typography sx={{ fontWeight: 600 }}>
                      {a.label ?? a.city}
                    </Typography>
                    {a.isDefault && (
                      <Chip size="small" color="primary" label="Основна" />
                    )}
                  </Stack>
                  <Typography variant="body2">{a.recipientName}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {a.phone}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {a.city}, {a.addressLine}
                  </Typography>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ pt: 1, mt: 'auto', flexWrap: 'wrap' }}
                  >
                    <Button size="small" onClick={() => openForm(a)}>
                      Змінити
                    </Button>
                    {!a.isDefault && (
                      <Button
                        size="small"
                        onClick={() =>
                          void updateAddress({
                            id: a.id,
                            isDefault: true,
                          }).then((r) => {
                            if ('error' in r) notify.fromError(r.error);
                          })
                        }
                      >
                        Зробити основною
                      </Button>
                    )}
                    <Button
                      size="small"
                      color="error"
                      onClick={() => setToDelete(a)}
                    >
                      Видалити
                    </Button>
                  </Stack>
                </Stack>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}

      <AddressFormDialog
        open={formOpen}
        address={editing}
        onClose={() => setFormOpen(false)}
      />
      <ConfirmDialog
        open={!!toDelete}
        title="Видалити адресу?"
        description={
          toDelete ? `${toDelete.city}, ${toDelete.addressLine}` : ''
        }
        confirmLabel="Видалити"
        destructive
        loading={deleting}
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          const result = await deleteAddress(toDelete.id);
          setToDelete(null);
          if (!('error' in result)) notify.success('Адресу видалено');
        }}
      />
    </>
  );
}
