import FilterListIcon from '@mui/icons-material/FilterList';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import {
  Badge,
  Box,
  Breadcrumbs,
  Button,
  Drawer,
  Grid,
  IconButton,
  Link,
  MenuItem,
  Pagination,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { ActiveFilterChips } from '../../components/product/ActiveFilterChips';
import { CatalogFilters } from '../../components/product/CatalogFilters';
import { ProductGrid } from '../../components/product/ProductGrid';
import { PRODUCT_SORT_OPTIONS } from '../../constants/product.constants';
import { ROUTES } from '../../constants/routes';
import { useCatalogFilters } from '../../hooks/useCatalogFilters';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useGetCategoriesQuery } from '../../store/api/categoriesApi';
import { useGetProductsQuery } from '../../store/api/productsApi';
import type { ProductSort } from '../../types';
import { formatItemsCount } from '../../utils/format';

export function CatalogPage() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { filters, setFilters, resetFilters, activeFiltersCount } =
    useCatalogFilters();
  const { data: categories, isLoading: categoriesLoading } =
    useGetCategoriesQuery();
  const { data, isLoading, isFetching, error, refetch } =
    useGetProductsQuery(filters);

  const category = categories?.find((c) => c.id === filters.categoryId);
  const title = filters.search
    ? `Результати пошуку «${filters.search}»`
    : (category?.name ?? 'Каталог товарів');
  useDocumentTitle(title);

  const sidebar = (
    <CatalogFilters
      categories={categories}
      categoriesLoading={categoriesLoading}
      filters={filters}
      activeCount={activeFiltersCount}
      onChange={(patch) => {
        setFilters(patch);
        if (!isDesktop) setFiltersOpen(false);
      }}
      onReset={resetFilters}
    />
  );

  const total = data?.meta.total ?? 0;
  const totalPages = data?.meta.totalPages ?? 0;

  return (
    <>
      <Breadcrumbs sx={{ mb: 1.5 }}>
        <Link href={ROUTES.home} underline="hover" color="inherit">
          Головна
        </Link>
        {category ? (
          <Link href={ROUTES.catalog} underline="hover" color="inherit">
            Каталог
          </Link>
        ) : (
          <Typography color="text.primary">Каталог</Typography>
        )}
        {category && (
          <Typography color="text.primary">{category.name}</Typography>
        )}
      </Breadcrumbs>
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: 'baseline', mb: 2.5, flexWrap: 'wrap' }}
      >
        <Typography variant="h3" component="h1">
          {title}
        </Typography>
        {data && (
          <Typography color="text.secondary">
            {formatItemsCount(total)}
          </Typography>
        )}
      </Stack>

      <Grid container spacing={3}>
        {isDesktop && <Grid size={{ md: 3 }}>{sidebar}</Grid>}
        <Grid size={{ xs: 12, md: 9 }}>
          <Stack
            direction="row"
            spacing={1.5}
            useFlexGap
            sx={{
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 2,
              flexWrap: 'wrap',
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              {!isDesktop && (
                <Button
                  variant="outlined"
                  startIcon={
                    <Badge badgeContent={activeFiltersCount} color="secondary">
                      <FilterListIcon />
                    </Badge>
                  }
                  onClick={() => setFiltersOpen(true)}
                  sx={{ mb: 1 }}
                >
                  Фільтри
                </Button>
              )}
              <ActiveFilterChips
                filters={filters}
                categories={categories}
                onChange={setFilters}
                onReset={resetFilters}
              />
            </Box>
            <TextField
              select
              size="small"
              label="Сортування"
              value={filters.sort}
              onChange={(e) =>
                setFilters({ sort: e.target.value as ProductSort })
              }
              fullWidth={false}
              sx={{ width: { xs: '100%', sm: 240 }, flexShrink: 0 }}
            >
              {PRODUCT_SORT_OPTIONS.map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          {error ? (
            <ErrorState error={error} onRetry={() => void refetch()} />
          ) : !isLoading && total === 0 ? (
            <EmptyState
              icon={<SearchOffIcon />}
              title="Нічого не знайдено"
              description="Спробуйте змінити запит або скинути фільтри."
              action={
                <Button variant="contained" href={ROUTES.catalog}>
                  Скинути все
                </Button>
              }
            />
          ) : (
            <Box
              sx={{
                opacity: isFetching && !isLoading ? 0.6 : 1,
                transition: 'opacity .2s',
              }}
            >
              <ProductGrid
                products={data?.items}
                loading={isLoading}
                columns={4}
                skeletonCount={9}
              />
            </Box>
          )}

          {totalPages > 1 && (
            <Stack sx={{ alignItems: 'center', mt: 4 }}>
              <Pagination
                count={totalPages}
                page={filters.page}
                onChange={(_e, page) => {
                  setFilters({ page });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                color="primary"
                shape="rounded"
                size={isDesktop ? 'large' : 'medium'}
              />
            </Stack>
          )}
        </Grid>
      </Grid>

      {!isDesktop && (
        <Drawer
          anchor="left"
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          slotProps={{ paper: { sx: { width: 320 } } }}
        >
          <Stack
            direction="row"
            sx={{
              alignItems: 'center',
              justifyContent: 'space-between',
              px: 2,
              py: 1,
            }}
          >
            <Typography variant="h5">Фільтри</Typography>
            <IconButton
              onClick={() => setFiltersOpen(false)}
              aria-label="Закрити"
            >
              <CloseIcon />
            </IconButton>
          </Stack>
          <Box sx={{ px: 1.5, pb: 2 }}>{sidebar}</Box>
        </Drawer>
      )}
    </>
  );
}
