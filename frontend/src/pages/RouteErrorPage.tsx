import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { Box, Button } from '@mui/material';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { EmptyState } from '../components/common/EmptyState';
import { NotFoundPage } from './NotFoundPage';

export function RouteErrorPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404)
    return <NotFoundPage />;
  const chunkFailed =
    error instanceof Error &&
    /dynamically imported module|Loading chunk/i.test(error.message);
  return (
    <Box
      sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 3 }}
    >
      <EmptyState
        icon={<ErrorOutlineIcon color="error" />}
        title={chunkFailed ? 'Доступна нова версія сайту' : 'Щось пішло не так'}
        description={
          chunkFailed
            ? 'Оновіть сторінку, щоб продовжити.'
            : 'Сталася непередбачена помилка. Спробуйте оновити сторінку.'
        }
        action={
          <Button variant="contained" onClick={() => window.location.reload()}>
            Оновити сторінку
          </Button>
        }
      />
    </Box>
  );
}
