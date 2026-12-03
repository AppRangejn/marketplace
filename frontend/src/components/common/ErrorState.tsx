import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import { Button } from '@mui/material';
import {
  getErrorMessage,
  getErrorTitle,
  type RequestError,
} from '../../utils/errors';
import { EmptyState } from './EmptyState';

interface ErrorStateProps {
  error?: RequestError;
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  error,
  title,
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <EmptyState
      icon={<ErrorOutlineIcon color="error" />}
      title={
        title ?? (error ? getErrorTitle(error) : 'Не вдалося завантажити дані')
      }
      description={message ?? getErrorMessage(error)}
      action={
        onRetry && (
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={onRetry}
          >
            Спробувати ще раз
          </Button>
        )
      }
    />
  );
}
