import { Grid } from '@mui/material';
import { useCart } from '../../hooks/useCart';
import type { Product } from '../../types';
import { ProductCard } from './ProductCard';
import { ProductCardSkeleton } from './ProductCardSkeleton';

interface ProductGridProps {
  products?: Product[];
  loading?: boolean;
  skeletonCount?: number;
  columns?: 4 | 5;
}

export function ProductGrid({
  products = [],
  loading,
  skeletonCount = 8,
  columns = 5,
}: ProductGridProps) {
  const { addToCart, quantityOf, canBuy } = useCart();
  const size = { xs: 6, sm: 4, md: 3, lg: 12 / columns };

  if (loading) {
    return (
      <Grid container spacing={1.5}>
        {Array.from({ length: skeletonCount }, (_, i) => (
          <Grid key={i} size={size}>
            <ProductCardSkeleton />
          </Grid>
        ))}
      </Grid>
    );
  }

  return (
    <Grid container spacing={1.5}>
      {products.map((product) => (
        <Grid key={product.id} size={size}>
          <ProductCard
            product={product}
            canBuy={canBuy}
            inCartQuantity={quantityOf(product.id)}
            onAddToCart={(p) => void addToCart(p)}
          />
        </Grid>
      ))}
    </Grid>
  );
}
