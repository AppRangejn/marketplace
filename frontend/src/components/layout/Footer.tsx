import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import {
  Box,
  Container,
  Divider,
  Grid,
  Link,
  Stack,
  Typography,
} from '@mui/material';
import type { ReactNode } from 'react';
import { APP_CONFIG } from '../../config/app.config';
import { catalogUrl, ROUTES } from '../../constants/routes';
import { useGetCategoriesQuery } from '../../store/api/categoriesApi';
import { Logo } from './Logo';

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack spacing={1}>
      <Typography variant="h6" sx={{ color: '#fff', mb: 0.5 }}>
        {title}
      </Typography>
      {children}
    </Stack>
  );
}

const linkSx = {
  color: 'grey.400',
  fontSize: '0.8125rem',
  '&:hover': { color: '#fff' },
} as const;

export function Footer() {
  const { data: categories = [] } = useGetCategoriesQuery();
  const { supportPhone, supportEmail } = APP_CONFIG;
  const hasContacts = !!(supportPhone || supportEmail);

  return (
    <Box
      component="footer"
      sx={{ bgcolor: '#1F2933', color: 'grey.400', mt: 5, pt: 4, pb: 2.5 }}
    >
      <Container maxWidth="xl">
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Stack spacing={1.5}>
              <Logo inverted />
              <Typography variant="body2" sx={{ maxWidth: 320 }}>
                Зручний каталог, актуальні залишки на складі та швидке
                оформлення замовлення.
              </Typography>
            </Stack>
          </Grid>
          <Grid size={{ xs: 6, md: 2 }}>
            <Column title="Покупцям">
              <Link href={ROUTES.catalog} sx={linkSx}>
                Каталог
              </Link>
              <Link href={ROUTES.cart} sx={linkSx}>
                Кошик
              </Link>
              <Link href={ROUTES.accountOrders} sx={linkSx}>
                Мої замовлення
              </Link>
              <Link href={ROUTES.account} sx={linkSx}>
                Особистий кабінет
              </Link>
            </Column>
          </Grid>
          {categories.length > 0 && (
            <Grid size={{ xs: 6, md: 3 }}>
              <Column title="Категорії">
                {categories.slice(0, 6).map((c) => (
                  <Link key={c.id} href={catalogUrl(c.id)} sx={linkSx}>
                    {c.name}
                  </Link>
                ))}
              </Column>
            </Grid>
          )}
          {hasContacts && (
            <Grid size={{ xs: 12, md: 3 }}>
              <Column title="Контакти">
                {supportPhone && (
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: 'center' }}
                  >
                    <PhoneOutlinedIcon sx={{ fontSize: 18 }} />
                    <Link
                      href={`tel:${supportPhone.replace(/[^\d+]/g, '')}`}
                      sx={linkSx}
                    >
                      {supportPhone}
                    </Link>
                  </Stack>
                )}
                {supportEmail && (
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: 'center' }}
                  >
                    <EmailOutlinedIcon sx={{ fontSize: 18 }} />
                    <Link href={`mailto:${supportEmail}`} sx={linkSx}>
                      {supportEmail}
                    </Link>
                  </Stack>
                )}
              </Column>
            </Grid>
          )}
        </Grid>
        <Divider sx={{ borderColor: 'rgba(255,255,255,.1)', my: 2.5 }} />
        <Typography variant="caption">
          © {new Date().getFullYear()} {APP_CONFIG.name}. Усі права захищено.
        </Typography>
      </Container>
    </Box>
  );
}
