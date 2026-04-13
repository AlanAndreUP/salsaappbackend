import { PaymentStatusLabel, UserRole } from 'src/shared/domain/types/enums';

export const AUTH_REPOSITORY = 'AUTH_REPOSITORY';

export interface AuthUserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string | null;
  role: UserRole;
  avatarUrl: string | null;
  phone: string | null;
  profileComplete: boolean;
  paymentStatus: PaymentStatusLabel;
  nextDueAt: Date | null;
  isActive: boolean;
}

export interface StoredRefreshToken {
  id: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface CreateStudentInput {
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
}

export interface AuthRepository {
  findUserByEmail(email: string): Promise<AuthUserRecord | null>;
  findUserById(id: string): Promise<AuthUserRecord | null>;
  createStudent(input: CreateStudentInput): Promise<AuthUserRecord>;
  saveRefreshToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void>;
  findActiveRefreshTokensByUserId(userId: string): Promise<StoredRefreshToken[]>;
  revokeRefreshToken(tokenId: string): Promise<void>;
  revokeAllRefreshTokensByUserId(userId: string): Promise<void>;
}
