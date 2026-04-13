import { Injectable } from '@nestjs/common';
import {
  AgeType as PrismaAgeType,
  PaymentStatus as PrismaPaymentStatus,
  UserRole as PrismaUserRole,
} from '@prisma/client';
import { AgeType, UserRole } from 'src/shared/domain/types/enums';
import { mapPaymentStatusLabel } from 'src/shared/domain/utils/status.utils';
import { PrismaService } from 'src/shared/infrastructure/database/prisma/prisma.service';
import {
  UpdateUserInput,
  UserRecord,
  UserRepository,
} from '../../domain/repositories/user.repository';

const toUserRecord = (user: {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  phone: string | null;
  role: PrismaUserRole;
  paymentStatus: PrismaPaymentStatus;
  nextDueAt: Date | null;
  profileComplete: boolean;
  birthDate: Date | null;
  ageType: PrismaAgeType | null;
  address: string | null;
  emergencyContact: string | null;
  bio: string | null;
  specialty: string | null;
  isActive: boolean;
  guardians: Array<{
    name: string;
    phone: string;
    email: string | null;
    relationship: string | null;
  }>;
}): UserRecord => ({
  id: user.id,
  name: user.name,
  email: user.email,
  avatarUrl: user.avatarUrl,
  phone: user.phone,
  role: user.role as UserRole,
  paymentStatus: mapPaymentStatusLabel(user.paymentStatus),
  nextDueAt: user.nextDueAt,
  profileComplete: user.profileComplete,
  birthDate: user.birthDate,
  ageType: user.ageType as AgeType | null,
  address: user.address,
  emergencyContact: user.emergencyContact,
  bio: user.bio,
  specialty: user.specialty,
  isActive: user.isActive,
  guardian: user.guardians[0] ?? null,
});

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<UserRecord | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        guardians: {
          orderBy: { name: 'asc' },
          take: 1,
        },
      },
    });

    return user ? toUserRecord(user) : null;
  }

  async updateById(id: string, input: UpdateUserInput): Promise<UserRecord> {
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        name: input.name,
        avatarUrl: input.avatarUrl,
        phone: input.phone,
        role: input.role as PrismaUserRole | undefined,
        isActive: input.isActive,
        bio: input.bio,
        specialty: input.specialty,
      },
      include: {
        guardians: {
          orderBy: { name: 'asc' },
          take: 1,
        },
      },
    });

    return toUserRecord(user);
  }

  async softDeleteById(id: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
