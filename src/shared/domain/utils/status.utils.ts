import { PaymentStatusCode, PaymentStatusLabel } from '../types/enums';
import { startOfDay } from './date.utils';

export const mapPaymentStatusLabel = (
  status: string | null | undefined,
): PaymentStatusLabel => {
  return status === PaymentStatusCode.CURRENT
    ? PaymentStatusLabel.CURRENT
    : PaymentStatusLabel.PENDING;
};

export const resolvePaymentStatusCode = (
  nextDueAt: Date | null,
  now = new Date(),
): PaymentStatusCode => {
  if (!nextDueAt) {
    return PaymentStatusCode.PENDING;
  }

  return nextDueAt >= startOfDay(now)
    ? PaymentStatusCode.CURRENT
    : PaymentStatusCode.PENDING;
};
