import AddIcon from '@mui/icons-material/Add';
import ArchiveOutlinedIcon from '@mui/icons-material/ArchiveOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import SearchIcon from '@mui/icons-material/Search';
import UnarchiveOutlinedIcon from '@mui/icons-material/UnarchiveOutlined';
import {
  Avatar,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { ProductFormDialog } from '../../components/admin/ProductFormDialog';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { StockBadge } from '../../components/product/StockBadge';
import {
  ADMIN_PAGE_SIZE_OPTIONS,
  DEFAULT_ADMIN_PAGE_SIZE,
} from '../../constants/pagination.constants';
import {
  PRODUCT_SORT_OPTIONS,
  PRODUCT_STATUS_OPTIONS,
  SEARCH_MAX_LENGTH,
} from '../../constants/product.constants';
import { ROUTES } from '../../constants/routes';
import { SEARCH_DEBOUNCE_MS } from '../../constants/ui.constants';
import { useDebounce } from '../../hooks/useDebounce';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useNotify } from '../../hooks/useNotify';
import { useGetCategoriesQuery } from '../../store/api/categoriesApi';
import {
  useArchiveProductMutation,
  useGetAdminProductsQuery,
  useUpdateProductMutation,
} from '../../store/api/productsApi';
import type { Product, ProductSort, ProductStatusFilter } from '../../types';
import { formatDate, formatPrice } from '../../utils/format';
import { productImage } from '../../utils/image';

type DialogState =
  { mode: 'closed' } | { mode: 'create' } | { mode: 'edit'; product: Product };

export default function AdminProductsPage() {
  useDocumentTitle('Товари');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim(), SEARCH_DEBOUNCE_MS);
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<ProductStatusFilter>('all');
  const [sort, setSort] = useState<ProductSort>('newest');
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(DEFAULT_ADMIN_PAGE_SIZE);
  const [dialog, setDialog] = useState<DialogState>({ mode: 'closed' });
  const [toArchive, setToArchive] = useState<Product | null>(null);

  const { data: categories = [] } = useGetCategoriesQuery();
  const { data, isLoading, isFetching, error, refetch } =
    useGetAdminProductsQuery({
      search: debouncedSearch || undefined,
      categoryId: categoryId || undefined,
      status,
      sort,
      page: page + 1,
      limit,
    });
  const [archiveProduct, { isLoading: archiving }] =
    useArchiveProductMutation();
  const [updateProduct] = useUpdateProductMutation();
  const notify = useNotify();

  const withReset =
    <T,>(setter: (v: T) => void) =>
    (v: T) => {
      setter(v);
      setPage(0);
    };

  const restore = async (product: Product) => {
    const result = await updateProduct({ id: product.id, isActive: true });
    if (!('error' in result))
      notify.success('Товар відновлено', `${product.name} знову в каталозі`);
  };

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Товари"
        subtitle={data ? `Знайдено: ${data.meta.total}` : undefined}
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setDialog({ mode: 'create' })}
          >
            Додати товар
          </Button>
        }
      />

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <TextField
            placeholder="Пошук за назвою"
            value={search}
            onChange={(e) => withReset(setSearch)(e.target.value)}
            sx={{ flex: 1, minWidth: { md: 240 } }}
            fullWidth={false}
            slotProps={{
              htmlInput: { maxLength: SEARCH_MAX_LENGTH },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              },
            }}
          />
          <TextField
            select
            label="Категорія"
            value={categoryId}
            onChange={(e) => withReset(setCategoryId)(e.target.value)}
            sx={{ width: { md: 200 }, flexShrink: 0 }}
            fullWidth={false}
            slotProps={{
              inputLabel: { shrink: true },
              select: { displayEmpty: true },
            }}
          >
            <MenuItem value="">Усі</MenuItem>
            {categories.map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Статус"
            value={status}
            onChange={(e) =>
              withReset(setStatus)(e.target.value as ProductStatusFilter)
            }
            sx={{ width: { md: 160 }, flexShrink: 0 }}
            fullWidth={false}
          >
            {PRODUCT_STATUS_OPTIONS.map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Сортування"
            value={sort}
            onChange={(e) => withReset(setSort)(e.target.value as ProductSort)}
            sx={{ width: { md: 240 }, flexShrink: 0 }}
            fullWidth={false}
          >
            {PRODUCT_SORT_OPTIONS.map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </Paper>

      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <Paper variant="outlined">
          <TableContainer
            sx={{
              opacity: isFetching && !isLoading ? 0.6 : 1,
              transition: 'opacity .2s',
            }}
          >
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Товар</TableCell>
                  <TableCell>Категорія</TableCell>
                  <TableCell align="right">Ціна</TableCell>
                  <TableCell>Залишок</TableCell>
                  <TableCell>Статус</TableCell>
                  <TableCell>Створено</TableCell>
                  <TableCell align="right">Дії</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoading
                  ? Array.from({ length: 5 }, (_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={7}>
                          <Skeleton height={40} />
                        </TableCell>
                      </TableRow>
                    ))
                  : data?.items.map((p) => (
                      <TableRow
                        key={p.id}
                        hover
                        sx={{ opacity: p.isActive ? 1 : 0.65 }}
                      >
                        <TableCell>
                          <Stack
                            direction="row"
                            spacing={1.5}
                            sx={{ alignItems: 'center' }}
                          >
                            <Avatar
                              variant="rounded"
                              src={productImage(p.imageUrl)}
                              alt={p.name}
                            />
                            <Typography
                              sx={{ fontWeight: 500, maxWidth: 280 }}
                              noWrap
                            >
                              {p.name}
                            </Typography>
                          </Stack>
                        </TableCell>
                        <TableCell>{p.category.name}</TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          {formatPrice(p.price)}
                        </TableCell>
                        <TableCell>
                          <StockBadge stock={p.stock} showCount />
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={p.isActive ? 'Активний' : 'Архів'}
                            color={p.isActive ? 'success' : 'default'}
                            variant={p.isActive ? 'filled' : 'outlined'}
                          />
                        </TableCell>
                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                          {formatDate(p.createdAt)}
                        </TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          {p.isActive && (
                            <Tooltip title="Відкрити на сайті">
                              <IconButton
                                href={ROUTES.product(p.id)}
                                target="_blank"
                                size="small"
                              >
                                <OpenInNewIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="Редагувати">
                            <IconButton
                              size="small"
                              onClick={() =>
                                setDialog({ mode: 'edit', product: p })
                              }
                            >
                              <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {p.isActive ? (
                            <Tooltip title="В архів">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => setToArchive(p)}
                              >
                                <ArchiveOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            <Tooltip title="Відновити">
                              <IconButton
                                size="small"
                                color="success"
                                onClick={() => void restore(p)}
                              >
                                <UnarchiveOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </TableContainer>
          {!isLoading && data?.items.length === 0 && (
            <EmptyState
              icon={<Inventory2OutlinedIcon />}
              title="Товарів не знайдено"
              description="Змініть фільтри або додайте новий товар."
            />
          )}
          <TablePagination
            component="div"
            count={data?.meta.total ?? 0}
            page={
              data && page >= data.meta.totalPages && data.meta.totalPages > 0
                ? 0
                : page
            }
            onPageChange={(_e, p) => setPage(p)}
            rowsPerPage={limit}
            rowsPerPageOptions={ADMIN_PAGE_SIZE_OPTIONS}
            onRowsPerPageChange={(e) =>
              withReset(setLimit)(Number(e.target.value))
            }
            labelRowsPerPage="На сторінці:"
            labelDisplayedRows={({ from, to, count }) =>
              `${from}–${to} з ${count}`
            }
          />
        </Paper>
      )}

      <ProductFormDialog
        open={dialog.mode !== 'closed'}
        product={dialog.mode === 'edit' ? dialog.product : null}
        onClose={() => setDialog({ mode: 'closed' })}
      />
      <ConfirmDialog
        open={!!toArchive}
        title="Перемістити товар в архів?"
        description={
          <>
            «{toArchive?.name}» зникне з каталогу та стане недоступним для
            покупки. Історія замовлень збережеться, товар можна буде відновити.
          </>
        }
        confirmLabel="В архів"
        destructive
        loading={archiving}
        onClose={() => setToArchive(null)}
        onConfirm={async () => {
          if (!toArchive) return;
          const result = await archiveProduct(toArchive.id);
          if (!('error' in result))
            notify.success('Товар архівовано', toArchive.name);
          setToArchive(null);
        }}
      />
    </Stack>
  );
}
