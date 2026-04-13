import { PaymentStatusLabel, UserRole } from 'src/shared/domain/types/enums';

export interface SessionResponseDto {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    avatarUrl: string | null;
    phone: string | null;
    profileComplete: boolean;
    paymentStatus: PaymentStatusLabel;
    nextDueAt: Date | null;
  };
}
