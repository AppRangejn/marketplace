import { Box, CircularProgress } from '@mui/material';

export function PageLoader({ fullScreen = false }: { fullScreen?: boolean }) {
  return (
    <Box
      sx={{
        display: 'grid',
        placeItems: 'center',
        minHeight: fullScreen ? '100vh' : 320,
      }}
    >
      <CircularProgress />
    </Box>
  );
}
