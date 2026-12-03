import StorefrontIcon from '@mui/icons-material/Storefront';
import { Box, Link, Typography } from '@mui/material';
import { APP_CONFIG } from '../../config/app.config';
import { ROUTES } from '../../constants/routes';

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link
      href={ROUTES.home}
      underline="none"
      sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}
    >
      <Box
        sx={{
          width: 32,
          height: 32,
          borderRadius: 1.5,
          bgcolor: 'primary.main',
          color: '#fff',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <StorefrontIcon sx={{ fontSize: 20 }} />
      </Box>
      <Typography
        variant="h5"
        component="span"
        color={inverted ? '#fff' : 'text.primary'}
        sx={{
          fontWeight: 800,
          fontSize: '1.125rem',
          display: { xs: 'none', sm: 'block' },
          letterSpacing: -0.3,
        }}
      >
        {APP_CONFIG.name}
      </Typography>
    </Link>
  );
}
