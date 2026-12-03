import AddIcon from '@mui/icons-material/Add';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import {
  Button,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { CategoryFormDialog } from '../../components/admin/CategoryFormDialog';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useNotify } from '../../hooks/useNotify';
import {
  useDeleteCategoryMutation,
  useGetCategoriesQuery,
} from '../../store/api/categoriesApi';
import type { Category } from '../../types';

type DialogState = { open: false } | { open: true; category: Category | null };

export default function AdminCategoriesPage() {
  useDocumentTitle('Категорії');
  const {
    data: categories,
    isLoading,
    error,
    refetch,
  } = useGetCategoriesQuery();
  const [deleteCategory, { isLoading: deleting }] = useDeleteCategoryMutation();
  const [dialog, setDialog] = useState<DialogState>({ open: false });
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const notify = useNotify();

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Категорії"
        subtitle={categories ? `Усього: ${categories.length}` : undefined}
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setDialog({ open: true, category: null })}
          >
            Додати категорію
          </Button>
        }
      />
      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <Paper variant="outlined">
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Назва</TableCell>
                  <TableCell>Slug</TableCell>
                  <TableCell>Опис</TableCell>
                  <TableCell align="right">Товарів</TableCell>
                  <TableCell align="right">Дії</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoading
                  ? Array.from({ length: 4 }, (_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={5}>
                          <Skeleton height={36} />
                        </TableCell>
                      </TableRow>
                    ))
                  : categories?.map((c) => (
                      <TableRow key={c.id} hover>
                        <TableCell>
                          <Stack
                            direction="row"
                            spacing={1.5}
                            sx={{ alignItems: 'center' }}
                          >
                            <CategoryIcon
                              slug={c.slug}
                              color="primary"
                              fontSize="small"
                            />
                            <Typography sx={{ fontWeight: 500 }}>
                              {c.name}
                            </Typography>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ fontFamily: 'monospace' }}
                          >
                            {c.slug}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ maxWidth: 320 }}>
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            noWrap
                          >
                            {c.description || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          {c.productsCount ?? 0}
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          <Tooltip title="Редагувати">
                            <IconButton
                              size="small"
                              onClick={() =>
                                setDialog({ open: true, category: c })
                              }
                            >
                              <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip
                            title={
                              c.productsCount
                                ? 'Спочатку перенесіть або видаліть товари категорії'
                                : 'Видалити'
                            }
                          >
                            <span>
                              <IconButton
                                size="small"
                                color="error"
                                disabled={!!c.productsCount}
                                onClick={() => setToDelete(c)}
                              >
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </TableContainer>
          {!isLoading && categories?.length === 0 && (
            <EmptyState
              icon={<CategoryOutlinedIcon />}
              title="Категорій ще немає"
              description="Створіть першу категорію."
            />
          )}
        </Paper>
      )}

      <CategoryFormDialog
        open={dialog.open}
        category={dialog.open ? dialog.category : null}
        onClose={() => setDialog({ open: false })}
      />
      <ConfirmDialog
        open={!!toDelete}
        title="Видалити категорію?"
        description={`Категорію «${toDelete?.name ?? ''}» буде видалено назавжди.`}
        confirmLabel="Видалити"
        destructive
        loading={deleting}
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          const result = await deleteCategory(toDelete.id);
          if (!('error' in result))
            notify.success('Категорію видалено', toDelete.name);
          setToDelete(null);
        }}
      />
    </Stack>
  );
}
