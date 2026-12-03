import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import { Badge, IconButton, Tooltip } from '@mui/material';
import { ROUTES } from '../../constants/routes';
import { useCart } from '../../hooks/useCart';

export function CartButton() {
  const { totalQuantity, canBuy } = useCart();
  if (!canBuy) return null;
  return (
    <Tooltip title="Кошик">
      <IconButton
        href={ROUTES.cart}
        aria-label={`Кошик, товарів: ${totalQuantity}`}
      >
        <Badge badgeContent={totalQuantity} color="secondary" max={99}>
          <ShoppingCartOutlinedIcon />
        </Badge>
      </IconButton>
    </Tooltip>
  );
}
