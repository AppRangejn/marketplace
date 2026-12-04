import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlineOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import {
  Avatar,
  Box,
  Button,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { useNotify } from '../../hooks/useNotify';
import { useLogoutMutation } from '../../store/api/authApi';

export function UserMenu() {
  const { user, isAdmin } = useAuth();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [logout] = useLogoutMutation();
  const navigate = useNavigate();
  const notify = useNotify();

  if (!user) {
    return (
      <Button
        href={ROUTES.login}
        color="inherit"
        startIcon={<PersonOutlineIcon />}
        sx={{ flexShrink: 0 }}
      >
        <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
          Увійти
        </Box>
      </Button>
    );
  }

  const go = (path: string) => {
    setAnchor(null);
    navigate(path);
  };
  const handleLogout = async () => {
    setAnchor(null);
    await logout();
    notify.info('Ви вийшли з акаунта');
    navigate(ROUTES.home);
  };

  return (
    <>
      <IconButton
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label="Акаунт"
        aria-haspopup="menu"
      >
        <Avatar
          sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 15 }}
        >
          {(user.name ?? user.email)[0]?.toUpperCase()}
        </Avatar>
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 240, mt: 1 } } }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography sx={{ fontWeight: 600 }}>
            {user.name ?? 'Мій акаунт'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {user.email}
          </Typography>
        </Box>
        <Divider />
        {isAdmin ? (
          <MenuItem onClick={() => go(ROUTES.admin)}>
            <ListItemIcon>
              <AdminPanelSettingsOutlinedIcon fontSize="small" />
            </ListItemIcon>
            Адмін-панель
          </MenuItem>
        ) : (
          [
            <MenuItem key="account" onClick={() => go(ROUTES.account)}>
              <ListItemIcon>
                <PersonOutlineIcon fontSize="small" />
              </ListItemIcon>
              Особистий кабінет
            </MenuItem>,
            <MenuItem key="orders" onClick={() => go(ROUTES.accountOrders)}>
              <ListItemIcon>
                <ReceiptLongOutlinedIcon fontSize="small" />
              </ListItemIcon>
              Мої замовлення
            </MenuItem>,
            <MenuItem
              key="addresses"
              onClick={() => go(ROUTES.accountAddresses)}
            >
              <ListItemIcon>
                <PlaceOutlinedIcon fontSize="small" />
              </ListItemIcon>
              Мої адреси
            </MenuItem>,
          ]
        )}
        <Divider />
        <MenuItem onClick={() => void handleLogout()}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Вийти
        </MenuItem>
      </Menu>
    </>
  );
}
