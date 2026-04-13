import { AgeType, PaymentStatusLabel, UserRole } from 'src/shared/domain/types/enums';

export const USER_REPOSITORY = 'USER_REPOSITORY';

export interface GuardianRecord {
  name: string;
  phone: string;
  email: string | null;
  relationship: string | null;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  phone: string | null;
  role: UserRole;
  paymentStatus: PaymentStatusLabel;
  nextDueAt: Date | null;
  profileComplete: boolean;
  birthDate: Date | null;
  ageType: AgeType | null;
  address: string | null;
  emergencyContact: string | null;
  bio: string | null;
  specialty: string | null;
  isActive: boolean;
  guardian: GuardianRecord | null;
}

export interface UpdateUserInput {
  name?: string;
  avatarUrl?: string;
  phone?: string;
  role?: UserRole;
  isActive?: boolean;
  bio?: string;
  specialty?: string;
}

export interface UserRepository {
  findById(id: string): Promise<UserRecord | null>;
  updateById(id: string, input: UpdateUserInput): Promise<UserRecord>;
  softDeleteById(id: string): Promise<void>;
}
