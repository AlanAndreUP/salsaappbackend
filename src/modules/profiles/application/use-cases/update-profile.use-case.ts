import { Injectable } from '@nestjs/common';
import { AgeType as PrismaAgeType } from '@prisma/client';
import {
  BadRequestAppError,
  NotFoundAppError,
} from 'src/shared/domain/errors/app-error';
import { AgeType } from 'src/shared/domain/types/enums';
import { mapPaymentStatusLabel } from 'src/shared/domain/utils/status.utils';
import { PrismaService } from 'src/shared/infrastructure/database/prisma/prisma.service';
import { UpdateProfileDto } from '../dto/update-profile.dto';

const computeProfileComplete = (input: {
  name: string | null | undefined;
  phone: string | null | undefined;
  birthDate: Date | null | undefined;
  ageType: AgeType | null | undefined;
  address: string | null | undefined;
  emergencyContact: string | null | undefined;
  guardianName?: string | null;
  guardianPhone?: string | null;
}): boolean => {
  const hasBaseFields = Boolean(
    input.name &&
      input.phone &&
      input.birthDate &&
      input.ageType &&
      input.address &&
      input.emergencyContact,
  );

  if (!hasBaseFields) {
    return false;
  }

  if (input.ageType === AgeType.CHILD) {
    return Boolean(input.guardianName && input.guardianPhone);
  }

  return true;
};

@Injectable()
export class UpdateProfileUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(input: {
    userId: string;
    dto: UpdateProfileDto;
    markAsComplete: boolean;
  }) {
    const currentUser = await this.prisma.user.findUnique({
      where: { id: input.userId },
      include: {
        guardians: {
          orderBy: { name: 'asc' },
          take: 1,
        },
      },
    });

    if (!currentUser) {
      throw new NotFoundAppError('Usuario no encontrado');
    }

    const currentGuardian = currentUser.guardians[0] ?? null;
    const resolvedAgeType = (input.dto.ageType ?? currentUser.ageType) as
      | AgeType
      | null;
    const birthDate = input.dto.birthDate
      ? new Date(input.dto.birthDate)
      : currentUser.birthDate;

    const mergedProfile = {
      name: input.dto.name ?? currentUser.name,
      phone: input.dto.phone ?? currentUser.phone,
      birthDate,
      ageType: resolvedAgeType,
      address: input.dto.address ?? currentUser.address,
      emergencyContact:
        input.dto.emergencyContact ?? currentUser.emergencyContact,
      guardianName: input.dto.guardianName ?? currentGuardian?.name ?? null,
      guardianPhone: input.dto.guardianPhone ?? currentGuardian?.phone ?? null,
    };

    const profileComplete = computeProfileComplete(mergedProfile);

    if (resolvedAgeType === AgeType.CHILD) {
      if (!mergedProfile.guardianName || !mergedProfile.guardianPhone) {
        throw new BadRequestAppError(
          'Si el estudiante es Nino, el acudiente es obligatorio',
        );
      }
    }

    if (input.markAsComplete && !profileComplete) {
      throw new BadRequestAppError(
        'No se puede completar el perfil porque faltan campos obligatorios',
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: input.userId },
        data: {
          name: input.dto.name,
          avatarUrl: input.dto.avatarUrl,
          phone: input.dto.phone,
          birthDate,
          ageType: input.dto.ageType as PrismaAgeType | undefined,
          address: input.dto.address,
          emergencyContact: input.dto.emergencyContact,
          bio: input.dto.bio,
          specialty: input.dto.specialty,
          profileComplete,
        },
      });

      if (resolvedAgeType === AgeType.CHILD) {
        if (currentGuardian) {
          await tx.guardian.update({
            where: { id: currentGuardian.id },
            data: {
              name: mergedProfile.guardianName!,
              phone: mergedProfile.guardianPhone!,
              email:
                input.dto.guardianEmail !== undefined
                  ? input.dto.guardianEmail
                  : currentGuardian.email,
              relationship:
                input.dto.guardianRelationship !== undefined
                  ? input.dto.guardianRelationship
                  : currentGuardian.relationship,
            },
          });
        } else {
          await tx.guardian.create({
            data: {
              userId: input.userId,
              name: mergedProfile.guardianName!,
              phone: mergedProfile.guardianPhone!,
              email: input.dto.guardianEmail,
              relationship: input.dto.guardianRelationship,
            },
          });
        }
      } else if (resolvedAgeType === AgeType.ADULT) {
        await tx.guardian.deleteMany({
          where: { userId: input.userId },
        });
      }
    });

    const updatedUser = await this.prisma.user.findUnique({
      where: { id: input.userId },
      include: {
        guardians: {
          orderBy: { name: 'asc' },
          take: 1,
        },
      },
    });

    if (!updatedUser) {
      throw new NotFoundAppError('Usuario no encontrado');
    }

    return {
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      avatarUrl: updatedUser.avatarUrl,
      phone: updatedUser.phone,
      role: updatedUser.role,
      paymentStatus: mapPaymentStatusLabel(updatedUser.paymentStatus),
      nextDueAt: updatedUser.nextDueAt,
      profileComplete: updatedUser.profileComplete,
      birthDate: updatedUser.birthDate,
      ageType: updatedUser.ageType,
      address: updatedUser.address,
      emergencyContact: updatedUser.emergencyContact,
      bio: updatedUser.bio,
      specialty: updatedUser.specialty,
      guardian: updatedUser.guardians[0] ?? null,
    };
  }
}
