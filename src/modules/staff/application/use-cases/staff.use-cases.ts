import { Injectable } from '@nestjs/common';
import { EnrollmentStatus, UserRole as PrismaUserRole } from '@prisma/client';
import { NotFoundAppError } from 'src/shared/domain/errors/app-error';
import { mapPaymentStatusLabel } from 'src/shared/domain/utils/status.utils';
import { PrismaService } from 'src/shared/infrastructure/database/prisma/prisma.service';

@Injectable()
export class ListProfessorsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute() {
    const professors = await this.prisma.user.findMany({
      where: {
        role: PrismaUserRole.Profesor,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        phone: true,
        bio: true,
        specialty: true,
        paymentStatus: true,
        nextDueAt: true,
        classesTeaching: {
          select: {
            id: true,
            name: true,
            level: true,
            dayOfWeek: true,
            startTime: true,
            endTime: true,
            room: true,
          },
          orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
        },
      },
      orderBy: { name: 'asc' },
    });

    return professors.map((professor) => ({
      ...professor,
      paymentStatus: mapPaymentStatusLabel(professor.paymentStatus),
    }));
  }
}

@Injectable()
export class GetProfessorDetailUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(professorId: string) {
    const professor = await this.prisma.user.findFirst({
      where: {
        id: professorId,
        role: PrismaUserRole.Profesor,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        phone: true,
        bio: true,
        specialty: true,
        paymentStatus: true,
        nextDueAt: true,
        classesTeaching: {
          select: {
            id: true,
            name: true,
            level: true,
            dayOfWeek: true,
            startTime: true,
            endTime: true,
            room: true,
            enrollments: {
              where: {
                status: EnrollmentStatus.ACTIVE,
              },
              select: {
                id: true,
              },
            },
          },
          orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
        },
      },
    });

    if (!professor) {
      throw new NotFoundAppError('Profesor no encontrado');
    }

    return {
      ...professor,
      paymentStatus: mapPaymentStatusLabel(professor.paymentStatus),
      classesTeaching: professor.classesTeaching.map((classItem) => ({
        ...classItem,
        studentCount: classItem.enrollments.length,
      })),
    };
  }
}
