import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { CATALOG_PAGE_SIZE, MAX_PAGE } from '../constants/pagination.constants';
import { SEARCH_MAX_LENGTH } from '../constants/product.constants';
import type { ProductQuery, ProductSort } from '../types';
import {
  isUuid,
  parseNumberParam,
  parsePositiveInt,
} from '../utils/query-params';

const SORTS: ProductSort[] = ['newest', 'price_asc', 'price_desc'];

export type CatalogFilters = Required<
  Pick<ProductQuery, 'page' | 'limit' | 'sort'>
> &
  Omit<ProductQuery, 'page' | 'limit' | 'sort'>;

export function useCatalogFilters() {
  const [params, setParams] = useSearchParams();

  const filters = useMemo<CatalogFilters>(() => {
    const sort = params.get('sort') as ProductSort | null;
    return {
      search:
        params.get('search')?.trim().slice(0, SEARCH_MAX_LENGTH).trim() ||
        undefined,
      categoryId: isUuid(params.get('categoryId'))
        ? (params.get('categoryId') ?? undefined)
        : undefined,
      minPrice: parseNumberParam(params.get('minPrice')),
      maxPrice: parseNumberParam(params.get('maxPrice')),
      inStock: params.get('inStock') === 'true' || undefined,
      sort: sort && SORTS.includes(sort) ? sort : 'newest',
      page: parsePositiveInt(params.get('page'), 1, MAX_PAGE),
      limit: CATALOG_PAGE_SIZE,
    };
  }, [params]);

  const setFilters = useCallback(
    (patch: Partial<Omit<CatalogFilters, 'limit'>>) => {
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(patch).forEach(([key, value]) => {
          if (
            value === undefined ||
            value === '' ||
            value === false ||
            value === null
          )
            next.delete(key);
          else next.set(key, String(value));
        });
        if (!('page' in patch)) next.delete('page');
        if (next.get('sort') === 'newest') next.delete('sort');
        if (next.get('page') === '1') next.delete('page');
        return next;
      });
    },
    [setParams],
  );

  const resetFilters = useCallback(() => {
    setParams((prev) => {
      const next = new URLSearchParams();
      const search = prev.get('search');
      if (search) next.set('search', search);
      return next;
    });
  }, [setParams]);

  const activeFiltersCount = [
    filters.categoryId,
    filters.minPrice,
    filters.maxPrice,
    filters.inStock,
  ].filter((v) => v !== undefined).length;

  return { filters, setFilters, resetFilters, activeFiltersCount };
}
