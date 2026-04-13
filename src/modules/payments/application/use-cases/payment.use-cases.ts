import { Injectable } from '@nestjs/common';
import {
  PaymentStatus as PrismaPaymentStatus,
  UserRole as PrismaUserRole,
} from '@prisma/client';
import {
  ForbiddenAppError,
  NotFoundAppError,
} from 'src/shared/domain/errors/app-error';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import {
  PaymentStatusLabel,
  UserRole,
} from 'src/shared/domain/types/enums';
import { mapPaymentStatusLabel, resolvePaymentStatusCode } from 'src/shared/domain/utils/status.utils';
import { PrismaService } from 'src/shared/infrastructure/database/prisma/prisma.service';

@Injectable()
export class RegisterPaymentUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    currentUser: AuthenticatedUser,
    input: {
      studentId: string;
      amount: number;
      paymentDate: string;
      dueDate: string;
    },
  ) {
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenAppError();
    }

    const student = await this.prisma.user.findUnique({
      where: { id: input.studentId },
      select: {
        id: true,
        role: true,
        name: true,
        email: true,
      },
    });

    if (!student || student.role !== PrismaUserRole.Estudiante) {
      throw new NotFoundAppError('Estudiante no encontrado');
    }

    const dueDate = new Date(input.dueDate);
    const paymentStatus = resolvePaymentStatusCode(dueDate);

    const payment = await this.prisma.payment.create({
      data: {
        studentId: input.studentId,
        amount: input.amount,
        paymentDate: new Date(input.paymentDate),
        dueDate,
        status: paymentStatus as PrismaPaymentStatus,
        registeredBy: currentUser.id,
      },
      include: {
        registrar: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    await this.prisma.user.update({
      where: { id: input.studentId },
      data: {
        paymentStatus: paymentStatus as PrismaPaymentStatus,
        nextDueAt: dueDate,
      },
    });

    return {
      id: payment.id,
      student,
      amount: Number(payment.amount),
      paymentDate: payment.paymentDate,
      dueDate: payment.dueDate,
      status:
        paymentStatus === PrismaPaymentStatus.AL_DIA
          ? PaymentStatusLabel.CURRENT
          : PaymentStatusLabel.PENDING,
      registeredBy: payment.registrar,
    };
  }
}

@Injectable()
export class ListStudentPaymentsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(currentUser: AuthenticatedUser, studentId: string) {
    if (currentUser.role !== UserRole.ADMIN && currentUser.id !== studentId) {
      throw new ForbiddenAppError();
    }

    const student = await this.prisma.user.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        paymentStatus: true,
        nextDueAt: true,
      },
    });

    if (!student || student.role !== PrismaUserRole.Estudiante) {
      throw new NotFoundAppError('Estudiante no encontrado');
    }

    const payments = await this.prisma.payment.findMany({
      where: { studentId },
      include: {
        registrar: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { paymentDate: 'desc' },
    });

    return {
      student: {
        id: student.id,
        name: student.name,
        email: student.email,
        paymentStatus: mapPaymentStatusLabel(student.paymentStatus),
        nextDueAt: student.nextDueAt,
      },
      payments: payments.map((payment) => ({
        id: payment.id,
        amount: Number(payment.amount),
        paymentDate: payment.paymentDate,
        dueDate: payment.dueDate,
        status: mapPaymentStatusLabel(payment.status),
        registeredBy: payment.registrar,
      })),
    };
  }
}

@Injectable()
export class ListPendingStudentsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(currentUser: AuthenticatedUser) {
    if (![UserRole.ADMIN, UserRole.PROFESSOR].includes(currentUser.role)) {
      throw new ForbiddenAppError();
    }

    const students = await this.prisma.user.findMany({
      where: {
        role: PrismaUserRole.Estudiante,
        paymentStatus: PrismaPaymentStatus.PENDIENTE,
      },
      select: {
        id: true,
        name: true,
        email: true,
        nextDueAt: true,
        paymentStatus: true,
      },
      orderBy: [{ nextDueAt: 'asc' }, { name: 'asc' }],
    });

    return students.map((student) => ({
      ...student,
      paymentStatus: mapPaymentStatusLabel(student.paymentStatus),
    }));
  }
}

@Injectable()
export class GetPaymentSummaryUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(currentUser: AuthenticatedUser) {
    if (![UserRole.ADMIN, UserRole.PROFESSOR].includes(currentUser.role)) {
      throw new ForbiddenAppError();
    }

    const [pendingStudents, currentStudents, paymentAggregate, recentPayments] =
      await Promise.all([
        this.prisma.user.count({
          where: {
            role: PrismaUserRole.Estudiante,
            paymentStatus: PrismaPaymentStatus.PENDIENTE,
          },
        }),
        this.prisma.user.count({
          where: {
            role: PrismaUserRole.Estudiante,
            paymentStatus: PrismaPaymentStatus.AL_DIA,
          },
        }),
        this.prisma.payment.aggregate({
          _sum: {
            amount: true,
          },
          _count: {
            id: true,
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
      pendingStudents,
      currentStudents,
      totalRevenue: Number(paymentAggregate._sum.amount ?? 0),
      totalPayments: paymentAggregate._count.id,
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
}
