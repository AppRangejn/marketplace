import {
  Box,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
} from '@mui/material';
import { catalogUrl, ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { useGetCategoriesQuery } from '../../store/api/categoriesApi';
import { CategoryIcon } from '../common/CategoryIcon';
import { Logo } from './Logo';

export function MobileNavDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { data: categories = [] } = useGetCategoriesQuery();
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <Drawer open={open} onClose={onClose}>
      <Box sx={{ width: 280 }} role="presentation" onClick={onClose}>
        <Box sx={{ p: 2 }}>
          <Logo />
        </Box>
        <Divider />
        <List subheader={<ListSubheader>Каталог</ListSubheader>}>
          <ListItemButton href={ROUTES.catalog}>
            <ListItemText primary="Усі товари" />
          </ListItemButton>
          {categories.map((c) => (
            <ListItemButton key={c.id} href={catalogUrl(c.id)}>
              <ListItemIcon>
                <CategoryIcon slug={c.slug} />
              </ListItemIcon>
              <ListItemText primary={c.name} />
            </ListItemButton>
          ))}
        </List>
        <Divider />
        <List>
          {!isAuthenticated && (
            <ListItemButton href={ROUTES.login}>
              <ListItemText primary="Увійти" />
            </ListItemButton>
          )}
          {isAuthenticated && !isAdmin && (
            <ListItemButton href={ROUTES.accountOrders}>
              <ListItemText primary="Мої замовлення" />
            </ListItemButton>
          )}
          {isAdmin && (
            <ListItemButton href={ROUTES.admin}>
              <ListItemText primary="Адмін-панель" />
            </ListItemButton>
          )}
        </List>
      </Box>
    </Drawer>
  );
}
