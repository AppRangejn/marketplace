import SearchOffIcon from '@mui/icons-material/SearchOff';
import { Button, Stack } from '@mui/material';
import { EmptyState } from '../components/common/EmptyState';
import { ROUTES } from '../constants/routes';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Сторінку не знайдено');
  return (
    <EmptyState
      icon={<SearchOffIcon />}
      title="Сторінку не знайдено"
      description="Можливо, її було видалено або ви перейшли за неправильним посиланням."
      action={
        <Stack direction="row" spacing={1.5}>
          <Button variant="contained" href={ROUTES.home}>
            На головну
          </Button>
          <Button variant="outlined" href={ROUTES.catalog}>
            До каталогу
          </Button>
        </Stack>
      }
    />
  );
}
