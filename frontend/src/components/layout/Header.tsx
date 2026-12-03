import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import {
  AppBar,
  Box,
  Button,
  Container,
  IconButton,
  Toolbar,
} from '@mui/material';
import { useState } from 'react';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { CartButton } from './CartButton';
import { CatalogMenu } from './CatalogMenu';
import { Logo } from './Logo';
import { MobileNavDrawer } from './MobileNavDrawer';
import { SearchBar } from './SearchBar';
import { UserMenu } from './UserMenu';

export function Header() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { isAdmin } = useAuth();

  return (
    <>
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Container maxWidth="xl">
          <Toolbar
            disableGutters
            sx={{ gap: { xs: 1, md: 2 }, minHeight: { xs: 56, md: 64 } }}
          >
            <IconButton
              sx={{ display: { md: 'none' } }}
              onClick={() => setDrawerOpen(true)}
              aria-label="Меню"
            >
              <MenuIcon />
            </IconButton>
            <Logo />
            <CatalogMenu />
            <Box sx={{ flex: 1, display: { xs: 'none', sm: 'flex' } }}>
              <SearchBar />
            </Box>
            <Box sx={{ flex: 1, display: { xs: 'block', sm: 'none' } }} />
            {isAdmin && (
              <Button
                href={ROUTES.admin}
                variant="outlined"
                startIcon={<AdminPanelSettingsOutlinedIcon />}
                sx={{
                  display: { xs: 'none', md: 'inline-flex' },
                  flexShrink: 0,
                }}
              >
                Адмін-панель
              </Button>
            )}
            <UserMenu />
            <CartButton />
          </Toolbar>
          <Box sx={{ display: { xs: 'flex', sm: 'none' }, pb: 1.5 }}>
            <SearchBar />
          </Box>
        </Container>
      </AppBar>
      <MobileNavDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
