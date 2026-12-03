import AppsIcon from '@mui/icons-material/Apps';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import {
  Button,
  Divider,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { catalogUrl } from '../../constants/routes';
import { useGetCategoriesQuery } from '../../store/api/categoriesApi';
import { CategoryIcon } from '../common/CategoryIcon';

export function CatalogMenu() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const { data: categories = [] } = useGetCategoriesQuery();
  const navigate = useNavigate();

  const go = (categoryId?: string) => {
    setAnchor(null);
    navigate(catalogUrl(categoryId));
  };

  return (
    <>
      <Button
        variant="contained"
        size="large"
        startIcon={<AppsIcon />}
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-haspopup="menu"
        sx={{ display: { xs: 'none', md: 'inline-flex' }, flexShrink: 0 }}
      >
        Каталог
      </Button>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        slotProps={{ paper: { sx: { width: 300, mt: 1 } } }}
      >
        {categories.map((c) => (
          <MenuItem key={c.id} onClick={() => go(c.id)}>
            <ListItemIcon>
              <CategoryIcon slug={c.slug} fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={c.name} />
            <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>
              {c.productsCount}
            </Typography>
            <ChevronRightIcon fontSize="small" color="action" />
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={() => go()}>
          <ListItemText
            primary="Усі товари"
            slotProps={{
              primary: { color: 'primary', sx: { fontWeight: 600 } },
            }}
          />
        </MenuItem>
      </Menu>
    </>
  );
}
