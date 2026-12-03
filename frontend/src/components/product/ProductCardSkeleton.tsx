import { Card, Skeleton, Stack } from '@mui/material';

export function ProductCardSkeleton() {
  return (
    <Card sx={{ height: '100%', p: 1.5 }}>
      <Skeleton
        variant="rectangular"
        sx={{ aspectRatio: '1 / 1', height: 'auto', mb: 1.5, borderRadius: 1 }}
      />
      <Skeleton />
      <Skeleton width="70%" />
      <Skeleton width="40%" />
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'center', mt: 1 }}
      >
        <Skeleton width={90} height={32} />
        <Skeleton variant="circular" width={32} height={32} />
      </Stack>
    </Card>
  );
}
