import {
  Alert,
  AlertTitle,
  Slide,
  Snackbar,
  type SlideProps,
} from '@mui/material';
import { useState } from 'react';
import { NOTIFICATION_AUTO_HIDE_MS } from '../../constants/ui.constants';
import { useAppDispatch, useAppSelector } from '../../hooks/store.hooks';
import {
  dismissNotification,
  selectCurrentNotification,
} from '../../store/slice/notifications.slice';

const SlideUp = (props: SlideProps) => <Slide {...props} direction="up" />;

export function Notifier() {
  const dispatch = useAppDispatch();
  const current = useAppSelector(selectCurrentNotification);
  const [closedId, setClosedId] = useState<string | null>(null);

  if (!current) return null;
  const open = closedId !== current.id;

  return (
    <Snackbar
      key={current.id}
      open={open}
      autoHideDuration={NOTIFICATION_AUTO_HIDE_MS}
      onClose={(_e, reason) =>
        reason !== 'clickaway' && setClosedId(current.id)
      }
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      slots={{ transition: SlideUp }}
      slotProps={{
        transition: {
          onExited: () => dispatch(dismissNotification(current.id)),
        },
      }}
    >
      <Alert
        severity={current.severity}
        variant="filled"
        onClose={() => setClosedId(current.id)}
        sx={{
          minWidth: 300,
          maxWidth: 420,
          boxShadow: 6,
          alignItems: 'flex-start',
        }}
      >
        {current.title && (
          <AlertTitle sx={{ fontWeight: 700, mb: current.message ? 0.25 : 0 }}>
            {current.title}
          </AlertTitle>
        )}
        {current.message}
      </Alert>
    </Snackbar>
  );
}
