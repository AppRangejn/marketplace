import { Button, Chip, Stack } from '@mui/material';
import type { CatalogFilters } from '../../hooks/useCatalogFilters';
import type { Category } from '../../types';
import { formatPrice } from '../../utils/format';

interface ActiveFilterChipsProps {
  filters: CatalogFilters;
  categories?: Category[];
  onChange: (patch: Partial<CatalogFilters>) => void;
  onReset: () => void;
}

export function ActiveFilterChips({
  filters,
  categories,
  onChange,
  onReset,
}: ActiveFilterChipsProps) {
  const chips: Array<{ key: string; label: string; onDelete: () => void }> = [];
  if (filters.search)
    chips.push({
      key: 'search',
      label: `«${filters.search}»`,
      onDelete: () => onChange({ search: undefined }),
    });
  if (filters.categoryId) {
    const name =
      categories?.find((c) => c.id === filters.categoryId)?.name ?? 'Категорія';
    chips.push({
      key: 'category',
      label: name,
      onDelete: () => onChange({ categoryId: undefined }),
    });
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const from =
      filters.minPrice !== undefined
        ? `від ${formatPrice(filters.minPrice)}`
        : '';
    const to =
      filters.maxPrice !== undefined
        ? `до ${formatPrice(filters.maxPrice)}`
        : '';
    chips.push({
      key: 'price',
      label: [from, to].filter(Boolean).join(' '),
      onDelete: () => onChange({ minPrice: undefined, maxPrice: undefined }),
    });
  }
  if (filters.inStock)
    chips.push({
      key: 'stock',
      label: 'В наявності',
      onDelete: () => onChange({ inStock: undefined }),
    });

  if (!chips.length) return null;
  return (
    <Stack
      direction="row"
      spacing={1}
      useFlexGap
      sx={{ flexWrap: 'wrap', alignItems: 'center' }}
    >
      {chips.map((c) => (
        <Chip
          key={c.key}
          label={c.label}
          onDelete={c.onDelete}
          variant="outlined"
          color="primary"
        />
      ))}
      {chips.length > 1 && (
        <Button size="small" color="inherit" onClick={onReset}>
          Очистити все
        </Button>
      )}
    </Stack>
  );
}
