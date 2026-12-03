import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import {
  Box,
  Button,
  Grid,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LinkBehavior } from '../../components/common/LinkBehavior';
import { ProductGrid } from '../../components/product/ProductGrid';
import { APP_CONFIG } from '../../config/app.config';
import { catalogUrl, ROUTES } from '../../constants/routes';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useGetCategoriesQuery } from '../../store/api/categoriesApi';
import { useGetProductsQuery } from '../../store/api/productsApi';
import type { ProductQuery } from '../../types';

const SECTION_LIMIT = 10;

function CategorySidebar() {
  const { data: categories, isLoading } = useGetCategoriesQuery();
  return (
    <Paper variant="outlined" sx={{ height: '100%', py: 0.5 }}>
      <List dense disablePadding>
        {isLoading
          ? Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} height={36} sx={{ mx: 2 }} />
            ))
          : categories?.map((c) => (
              <ListItemButton
                key={c.id}
                href={catalogUrl(c.id)}
                sx={{ py: 0.75, mx: 0.5 }}
              >
                <ListItemIcon sx={{ minWidth: 32, color: 'primary.main' }}>
                  <CategoryIcon slug={c.slug} sx={{ fontSize: 20 }} />
                </ListItemIcon>
                <ListItemText primary={c.name} />
              </ListItemButton>
            ))}
        <ListItemButton href={ROUTES.catalog} sx={{ py: 0.75, mx: 0.5 }}>
          <ListItemText
            primary="Усі товари"
            slotProps={{
              primary: { sx: { fontWeight: 600, color: 'primary.main' } },
            }}
          />
        </ListItemButton>
      </List>
    </Paper>
  );
}

function Hero() {
  return (
    <Paper
      sx={{
        height: '100%',
        minHeight: 240,
        p: { xs: 3, md: 5 },
        color: '#fff',
        background:
          'linear-gradient(115deg, #0A6359 0%, #0D7C70 55%, #2A9D8F 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          right: { sm: -40, md: 40 },
          bottom: -80,
          width: 280,
          height: 280,
          borderRadius: '50%',
          border: '40px solid rgba(255,255,255,.08)',
          display: { xs: 'none', sm: 'block' },
        }}
      />
      <Box sx={{ position: 'relative', maxWidth: 520 }}>
        <Typography
          component="h1"
          sx={{
            fontSize: { xs: 24, md: 32 },
            fontWeight: 700,
            lineHeight: 1.2,
            mb: 1.5,
          }}
        >
          {APP_CONFIG.name} — усе потрібне в одному місці
        </Typography>
        <Typography sx={{ opacity: 0.9, mb: 3, fontSize: '0.9375rem' }}>
          Обирайте товари з актуальною наявністю та оформлюйте замовлення за
          кілька хвилин.
        </Typography>
        <Button
          variant="contained"
          href={ROUTES.catalog}
          endIcon={<ArrowForwardIcon />}
          sx={{
            bgcolor: '#fff',
            color: 'primary.dark',
            '&:hover': { bgcolor: 'grey.100' },
          }}
        >
          Перейти до каталогу
        </Button>
      </Box>
    </Paper>
  );
}

function SectionTitle({ title, link }: { title: string; link?: string }) {
  return (
    <Stack
      direction="row"
      sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}
    >
      <Typography variant="h4" component="h2">
        {title}
      </Typography>
      {link && (
        <Button
          href={link}
          size="small"
          endIcon={<ArrowForwardIcon fontSize="small" />}
        >
          Дивитись усі
        </Button>
      )}
    </Stack>
  );
}

function ProductSection({
  title,
  query,
  link,
}: {
  title: string;
  query: ProductQuery;
  link: string;
}) {
  const { data, isLoading, error, refetch } = useGetProductsQuery({
    ...query,
    limit: SECTION_LIMIT,
  });
  if (!isLoading && !error && !data?.items.length) return null;
  return (
    <Box component="section" sx={{ mb: 4 }}>
      <SectionTitle title={title} link={link} />
      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <ProductGrid
          products={data?.items}
          loading={isLoading}
          skeletonCount={5}
        />
      )}
    </Box>
  );
}

function CategoryTiles() {
  const { data: categories } = useGetCategoriesQuery();
  if (!categories?.length) return null;
  return (
    <Box component="section" sx={{ mb: 4 }}>
      <SectionTitle title="Категорії" />
      <Grid container spacing={1.5}>
        {categories.map((c) => (
          <Grid key={c.id} size={{ xs: 6, sm: 4, md: 2 }}>
            <Paper
              variant="outlined"
              component={LinkBehavior}
              href={catalogUrl(c.id)}
              sx={tileSx}
            >
              <CategoryIcon
                slug={c.slug}
                sx={{ fontSize: 32, color: 'primary.main' }}
              />
              <Typography
                sx={{ fontWeight: 600, mt: 1, fontSize: '0.875rem' }}
                noWrap
              >
                {c.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {c.productsCount ?? 0} товарів
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}

const tileSx = {
  p: 2,
  textAlign: 'center',
  display: 'block',
  textDecoration: 'none',
  color: 'inherit',
  transition: 'box-shadow .15s, border-color .15s',
  '&:hover': {
    borderColor: 'primary.main',
    boxShadow: '0 4px 16px rgba(31, 41, 51, .1)',
  },
} as const;

export function HomePage() {
  useDocumentTitle();
  const { data: anyProducts, isLoading } = useGetProductsQuery({ limit: 1 });

  return (
    <>
      <Grid container spacing={1.5} sx={{ mb: 4 }}>
        <Grid
          size={{ md: 3, lg: 2.5 }}
          sx={{ display: { xs: 'none', md: 'block' } }}
        >
          <CategorySidebar />
        </Grid>
        <Grid size={{ xs: 12, md: 9, lg: 9.5 }}>
          <Hero />
        </Grid>
      </Grid>

      {!isLoading && anyProducts?.meta.total === 0 ? (
        <EmptyState
          icon={<Inventory2OutlinedIcon />}
          title="Товари скоро зʼявляться"
          description="Ми наповнюємо каталог. Зазирніть трохи пізніше."
        />
      ) : (
        <>
          <CategoryTiles />
          <ProductSection
            title="Новинки"
            query={{ sort: 'newest', inStock: true }}
            link={`${ROUTES.catalog}?inStock=true`}
          />
          <ProductSection
            title="Найкращі ціни"
            query={{ sort: 'price_asc', inStock: true }}
            link={`${ROUTES.catalog}?sort=price_asc&inStock=true`}
          />
        </>
      )}
    </>
  );
}
