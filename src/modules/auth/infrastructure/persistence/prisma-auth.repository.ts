import { Injectable } from '@nestjs/common';
import {
  PaymentStatus as PrismaPaymentStatus,
  UserRole as PrismaUserRole,
} from '@prisma/client';
import { UserRole } from 'src/shared/domain/types/enums';
import { mapPaymentStatusLabel } from 'src/shared/domain/utils/status.utils';
import { PrismaService } from 'src/shared/infrastructure/database/prisma/prisma.service';
import {
  AuthRepository,
  AuthUserRecord,
  CreateStudentInput,
  StoredRefreshToken,
} from '../../domain/repositories/auth.repository';

const toAuthUserRecord = (user: {
  id: string;
  name: string;
  email: string;
  passwordHash: string | null;
  role: PrismaUserRole;
  avatarUrl: string | null;
  phone: string | null;
  profileComplete: boolean;
  paymentStatus: PrismaPaymentStatus;
  nextDueAt: Date | null;
  isActive: boolean;
}): AuthUserRecord => ({
  id: user.id,
  name: user.name,
  email: user.email,
  passwordHash: user.passwordHash,
  role: user.role as UserRole,
  avatarUrl: user.avatarUrl,
  phone: user.phone,
  profileComplete: user.profileComplete,
  paymentStatus: mapPaymentStatusLabel(user.paymentStatus),
  nextDueAt: user.nextDueAt,
  isActive: user.isActive,
});

@Injectable()
export class PrismaAuthRepository implements AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findUserByEmail(email: string): Promise<AuthUserRecord | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    return user ? toAuthUserRecord(user) : null;
  }

  async findUserById(id: string): Promise<AuthUserRecord | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    return user ? toAuthUserRecord(user) : null;
  }

  async createStudent(input: CreateStudentInput): Promise<AuthUserRecord> {
    const user = await this.prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        phone: input.phone,
        role: PrismaUserRole.Estudiante,
      },
    });

    return toAuthUserRecord(user);
  }

  async saveRefreshToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    });
  }

  async findActiveRefreshTokensByUserId(userId: string): Promise<StoredRefreshToken[]> {
    return this.prisma.refreshToken.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        tokenHash: true,
        expiresAt: true,
      },
    });
  }

  async revokeRefreshToken(tokenId: string): Promise<void> {
    await this.prisma.refreshToken.update({
      where: { id: tokenId },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllRefreshTokensByUserId(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }
}
