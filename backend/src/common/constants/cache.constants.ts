export const CATALOG_CACHE_PREFIX = 'catalog';
export const CATALOG_CACHE_VERSION_KEY = `${CATALOG_CACHE_PREFIX}:version`;

export const CATALOG_SCOPE = {
  PRODUCT_LIST: 'products:list',
  PRODUCT: 'products:one',
} as const;
