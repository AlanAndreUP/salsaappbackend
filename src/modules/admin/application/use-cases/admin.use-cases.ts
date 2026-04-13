import { Injectable } from '@nestjs/common';
import {
  EnrollmentStatus,
  MessageType,
  PaymentStatus,
  RecipientScope,
  UserRole as PrismaUserRole,
} from '@prisma/client';
import { ForbiddenAppError } from 'src/shared/domain/errors/app-error';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { UserRole } from 'src/shared/domain/types/enums';
import { mapPaymentStatusLabel } from 'src/shared/domain/utils/status.utils';
import { PrismaService } from 'src/shared/infrastructure/database/prisma/prisma.service';

const ensureAdmin = (currentUser: AuthenticatedUser): void => {
  if (currentUser.role !== UserRole.ADMIN) {
    throw new ForbiddenAppError();
  }
};

@Injectable()
export class AdminQueriesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(currentUser: AuthenticatedUser) {
    ensureAdmin(currentUser);

    const [
      totalStudents,
      totalProfessors,
      totalClasses,
      pendingStudents,
      totalMessages,
      revenueAggregate,
      recentPayments,
    ] = await Promise.all([
      this.prisma.user.count({
        where: { role: PrismaUserRole.Estudiante },
      }),
      this.prisma.user.count({
        where: { role: PrismaUserRole.Profesor },
      }),
      this.prisma.class.count(),
      this.prisma.user.count({
        where: {
          role: PrismaUserRole.Estudiante,
          paymentStatus: PaymentStatus.PENDIENTE,
        },
      }),
      this.prisma.message.count(),
      this.prisma.payment.aggregate({
        _sum: {
          amount: true,
        },
      }),
      this.prisma.payment.findMany({
        take: 5,
        orderBy: { paymentDate: 'desc' },
        include: {
          student: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
    ]);

    return {
      totals: {
        totalStudents,
        totalProfessors,
        totalClasses,
        pendingStudents,
        totalMessages,
      },
      revenue: {
        totalRevenue: Number(revenueAggregate._sum.amount ?? 0),
      },
      recentPayments: recentPayments.map((payment) => ({
        id: payment.id,
        amount: Number(payment.amount),
        paymentDate: payment.paymentDate,
        dueDate: payment.dueDate,
        status: mapPaymentStatusLabel(payment.status),
        student: payment.student,
      })),
    };
  }

  async listStudents(currentUser: AuthenticatedUser, query?: string) {
    ensureAdmin(currentUser);

    const students = await this.prisma.user.findMany({
      where: {
        role: PrismaUserRole.Estudiante,
        OR: query
          ? [
              { name: { contains: query, mode: 'insensitive' } },
              { email: { contains: query, mode: 'insensitive' } },
            ]
          : undefined,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        profileComplete: true,
        paymentStatus: true,
        nextDueAt: true,
        isActive: true,
      },
      orderBy: { name: 'asc' },
    });

    return students.map((student) => ({
      ...student,
      paymentStatus: mapPaymentStatusLabel(student.paymentStatus),
    }));
  }

  async listProfessors(currentUser: AuthenticatedUser, query?: string) {
    ensureAdmin(currentUser);

    return this.prisma.user.findMany({
      where: {
        role: PrismaUserRole.Profesor,
        OR: query
          ? [
              { name: { contains: query, mode: 'insensitive' } },
              { email: { contains: query, mode: 'insensitive' } },
              { specialty: { contains: query, mode: 'insensitive' } },
            ]
          : undefined,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        specialty: true,
        bio: true,
        isActive: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async listClasses(currentUser: AuthenticatedUser) {
    ensureAdmin(currentUser);

    return this.prisma.class.findMany({
      include: {
        professor: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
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
    });
  }

  async listMessages(currentUser: AuthenticatedUser) {
    ensureAdmin(currentUser);

    const messages = await this.prisma.message.findMany({
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: { sentAt: 'desc' },
    });

    return messages.map((message) => ({
      ...message,
      type: message.type === MessageType.MESSAGE ? 'message' : 'notification',
      recipientScope: message.recipientScope === RecipientScope.USER ? 'user' : 'all',
    }));
  }
}
