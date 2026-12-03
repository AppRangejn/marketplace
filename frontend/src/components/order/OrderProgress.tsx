import { Alert, Step, StepLabel, Stepper } from '@mui/material';
import {
  ORDER_FLOW,
  ORDER_STATUS_LABELS,
} from '../../constants/order.constants';
import type { OrderStatus } from '../../types';

export function OrderProgress({
  status,
  cancelReason,
}: {
  status: OrderStatus;
  cancelReason?: string | null;
}) {
  if (status === 'CANCELLED') {
    return (
      <Alert severity="error" variant="outlined">
        Замовлення скасоване{cancelReason ? `: ${cancelReason}` : ''}
      </Alert>
    );
  }
  const active = ORDER_FLOW.indexOf(status);
  return (
    <Stepper
      activeStep={status === 'COMPLETED' ? ORDER_FLOW.length : active}
      alternativeLabel
    >
      {ORDER_FLOW.map((s) => (
        <Step key={s}>
          <StepLabel>{ORDER_STATUS_LABELS[s]}</StepLabel>
        </Step>
      ))}
    </Stepper>
  );
}
