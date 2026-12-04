import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlineOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import { Avatar, Grid, Paper, Stack, Typography } from '@mui/material';
import { Outlet } from 'react-router';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { NavList, type NavItem } from './NavList';

const ITEMS: NavItem[] = [
  {
    to: ROUTES.account,
    label: 'Профіль',
    icon: <PersonOutlineIcon />,
    end: true,
  },
  {
    to: ROUTES.accountOrders,
    label: 'Мої замовлення',
    icon: <ReceiptLongOutlinedIcon />,
  },
  {
    to: ROUTES.accountAddresses,
    label: 'Мої адреси',
    icon: <PlaceOutlinedIcon />,
  },
  { to: ROUTES.cart, label: 'Кошик', icon: <ShoppingCartOutlinedIcon /> },
];

export function AccountLayout() {
  const { user } = useAuth();
  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 3 }}>
        <Paper
          variant="outlined"
          sx={{ p: 2, position: { md: 'sticky' }, top: { md: 100 } }}
        >
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: 'center', px: 1, pb: 1 }}
          >
            <Avatar sx={{ bgcolor: 'primary.main' }}>
              {(user?.name ?? user?.email ?? '?')[0]?.toUpperCase()}
            </Avatar>
            <div style={{ minWidth: 0 }}>
              <Typography noWrap sx={{ fontWeight: 600 }}>
                {user?.name ?? 'Покупець'}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {user?.email}
              </Typography>
            </div>
          </Stack>
          <NavList items={ITEMS} />
        </Paper>
      </Grid>
      <Grid size={{ xs: 12, md: 9 }}>
        <Outlet />
      </Grid>
    </Grid>
  );
}
