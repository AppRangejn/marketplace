import { Box, Paper, Skeleton, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';

export interface KpiCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  hint?: ReactNode;
  color?: 'primary' | 'secondary' | 'success' | 'error' | 'info' | 'warning';
  loading?: boolean;
}

export function KpiCard({
  label,
  value,
  icon,
  hint,
  color = 'primary',
  loading,
}: KpiCardProps) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, height: '100%' }}>
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: 'center', mb: 1.5 }}
      >
        {icon && (
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              display: 'grid',
              placeItems: 'center',
              bgcolor: `${color}.main`,
              color: `${color}.contrastText`,
              flexShrink: 0,
              '& svg': { fontSize: 20 },
            }}
          >
            {icon}
          </Box>
        )}
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
      </Stack>
      <Typography variant="h4" component="p" sx={{ whiteSpace: 'nowrap' }}>
        {loading ? <Skeleton width="70%" /> : value}
      </Typography>
      {hint && (
        <Typography variant="caption" color="text.secondary">
          {loading ? <Skeleton width="50%" /> : hint}
        </Typography>
      )}
    </Paper>
  );
}
