import { Injectable } from '@nestjs/common';
import { PaymentStatus as PrismaPaymentStatus, UserRole as PrismaUserRole } from '@prisma/client';
import { ForbiddenAppError } from 'src/shared/domain/errors/app-error';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { UserRole } from 'src/shared/domain/types/enums';
import {
  addDays,
  endOfDay,
  startOfDay,
} from 'src/shared/domain/utils/date.utils';
import { mapPaymentStatusLabel } from 'src/shared/domain/utils/status.utils';
import { PrismaService } from 'src/shared/infrastructure/database/prisma/prisma.service';

@Injectable()
export class GetDueDatesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(currentUser: AuthenticatedUser) {
    if (![UserRole.ADMIN, UserRole.PROFESSOR].includes(currentUser.role)) {
      throw new ForbiddenAppError();
    }

    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const upcomingEnd = endOfDay(addDays(now, 7));

    const students = await this.prisma.user.findMany({
      where: {
        role: PrismaUserRole.Estudiante,
        nextDueAt: {
          not: null,
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        paymentStatus: true,
        nextDueAt: true,
      },
      orderBy: [{ nextDueAt: 'asc' }, { name: 'asc' }],
    });

    const normalize = (student: typeof students[number]) => ({
      ...student,
      paymentStatus: mapPaymentStatusLabel(student.paymentStatus),
    });

    return {
      overdue: students
        .filter((student) => student.nextDueAt && student.nextDueAt < todayStart)
        .map(normalize),
      dueToday: students
        .filter(
          (student) =>
            student.nextDueAt &&
            student.nextDueAt >= todayStart &&
            student.nextDueAt <= todayEnd,
        )
        .map(normalize),
      upcoming: students
        .filter(
          (student) =>
            student.nextDueAt &&
            student.nextDueAt > todayEnd &&
            student.nextDueAt <= upcomingEnd,
        )
        .map(normalize),
      pendingOnly: students
        .filter((student) => student.paymentStatus === PrismaPaymentStatus.PENDIENTE)
        .map(normalize),
    };
  }
}
