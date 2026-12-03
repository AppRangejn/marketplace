import {
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Skeleton,
  Typography,
} from '@mui/material';
import type { ReactNode } from 'react';
import type { CatalogFilters as Filters } from '../../hooks/useCatalogFilters';
import type { Category } from '../../types';
import { PriceRangeForm } from '../forms/PriceRangeForm';

interface CatalogFiltersProps {
  categories?: Category[];
  categoriesLoading?: boolean;
  filters: Filters;
  activeCount: number;
  onChange: (patch: Partial<Filters>) => void;
  onReset: () => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box sx={{ py: 2 }}>
      <Typography variant="h6" sx={{ mb: 1.5 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

export function CatalogFilters({
  categories,
  categoriesLoading,
  filters,
  activeCount,
  onChange,
  onReset,
}: CatalogFiltersProps) {
  return (
    <Paper variant="outlined" sx={{ px: 2.5, py: 1 }}>
      <Section title="Категорії">
        <List dense disablePadding>
          <ListItemButton
            selected={!filters.categoryId}
            onClick={() => onChange({ categoryId: undefined })}
          >
            <ListItemText primary="Усі категорії" />
          </ListItemButton>
          {categoriesLoading
            ? Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} height={36} />
              ))
            : categories?.map((c) => (
                <ListItemButton
                  key={c.id}
                  selected={filters.categoryId === c.id}
                  onClick={() => onChange({ categoryId: c.id })}
                >
                  <ListItemText primary={c.name} />
                  <Typography variant="caption" color="text.secondary">
                    {c.productsCount ?? ''}
                  </Typography>
                </ListItemButton>
              ))}
        </List>
      </Section>
      <Divider />
      <Section title="Ціна, ₴">
        <PriceRangeForm
          minPrice={filters.minPrice}
          maxPrice={filters.maxPrice}
          onApply={(range) => onChange(range)}
        />
      </Section>
      <Divider />
      <Section title="Наявність">
        <FormControlLabel
          control={
            <Checkbox
              checked={!!filters.inStock}
              onChange={(e) =>
                onChange({ inStock: e.target.checked || undefined })
              }
            />
          }
          label="Тільки в наявності"
        />
      </Section>
      {activeCount > 0 && (
        <Box sx={{ pb: 2 }}>
          <Button
            fullWidth
            variant="outlined"
            color="inherit"
            onClick={onReset}
          >
            Скинути фільтри ({activeCount})
          </Button>
        </Box>
      )}
    </Paper>
  );
}
