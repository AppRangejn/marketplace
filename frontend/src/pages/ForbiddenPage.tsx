import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { Box, Button } from '@mui/material';
import { EmptyState } from '../components/common/EmptyState';
import { ROUTES } from '../constants/routes';
import { useAuth } from '../hooks/useAuth';

export function ForbiddenPage() {
  const { isAdmin } = useAuth();
  return (
    <Box sx={{ py: 6 }}>
      <EmptyState
        icon={<LockOutlinedIcon />}
        title="Доступ обмежено"
        description={
          isAdmin
            ? 'Кошик і замовлення доступні лише покупцям. Адміністратор керує магазином в адмін-панелі.'
            : 'Ця сторінка доступна лише адміністраторам.'
        }
        action={
          <Button
            variant="contained"
            href={isAdmin ? ROUTES.admin : ROUTES.home}
          >
            {isAdmin ? 'До адмін-панелі' : 'На головну'}
          </Button>
        }
      />
    </Box>
  );
}
