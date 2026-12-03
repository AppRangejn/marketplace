import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import {
  AppBar,
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  Toolbar,
  Typography,
} from '@mui/material';
import { Suspense, useState } from 'react';
import { Outlet, ScrollRestoration, useNavigate } from 'react-router';
import { ROUTES } from '../../constants/routes';
import { ADMIN_DRAWER_WIDTH } from '../../constants/ui.constants';
import { useAuth } from '../../hooks/useAuth';
import { useLogoutMutation } from '../../store/api/authApi';
import { PageLoader } from '../common/PageLoader';
import { Logo } from './Logo';
import { NavList, type NavItem } from './NavList';

const ITEMS: NavItem[] = [
  {
    to: ROUTES.admin,
    label: 'Дашборд',
    icon: <DashboardOutlinedIcon />,
    end: true,
  },
  {
    to: ROUTES.adminOrders,
    label: 'Замовлення',
    icon: <ReceiptLongOutlinedIcon />,
  },
  {
    to: ROUTES.adminProducts,
    label: 'Товари',
    icon: <Inventory2OutlinedIcon />,
  },
  {
    to: ROUTES.adminCategories,
    label: 'Категорії',
    icon: <CategoryOutlinedIcon />,
  },
];

export function AdminLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const [logout] = useLogoutMutation();
  const navigate = useNavigate();

  const drawer = (
    <Box
      sx={{ p: 2, display: 'flex', flexDirection: 'column', height: '100%' }}
    >
      <Box sx={{ px: 1, pb: 2 }}>
        <Logo />
      </Box>
      <Typography variant="overline" color="text.secondary" sx={{ px: 1 }}>
        Адміністрування
      </Typography>
      <NavList items={ITEMS} onNavigate={() => setMobileOpen(false)} />
      <Box sx={{ flex: 1 }} />
      <Divider sx={{ mb: 1 }} />
      <NavList
        items={[
          {
            to: ROUTES.home,
            label: 'Повернутися на сайт',
            icon: <StorefrontOutlinedIcon />,
          },
        ]}
      />
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Box
        component="nav"
        sx={{ width: { md: ADMIN_DRAWER_WIDTH }, flexShrink: { md: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { width: ADMIN_DRAWER_WIDTH },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              width: ADMIN_DRAWER_WIDTH,
              borderColor: 'divider',
            },
          }}
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}
      >
        <AppBar
          position="sticky"
          color="inherit"
          elevation={0}
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Toolbar sx={{ gap: 1 }}>
            <IconButton
              sx={{ display: { md: 'none' } }}
              onClick={() => setMobileOpen(true)}
              aria-label="Меню"
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" sx={{ flex: 1 }}>
              Адмін-панель
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ display: { xs: 'none', sm: 'block' } }}
            >
              {user?.email}
            </Typography>
            <Button
              color="inherit"
              startIcon={<LogoutIcon />}
              onClick={async () => {
                await logout();
                navigate(ROUTES.home);
              }}
            >
              Вийти
            </Button>
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ p: { xs: 2, md: 3 }, flex: 1 }}>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </Box>
      </Box>
      <ScrollRestoration />
    </Box>
  );
}
