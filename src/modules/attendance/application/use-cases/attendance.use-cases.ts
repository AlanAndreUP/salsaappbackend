import { Injectable } from '@nestjs/common';
import { EnrollmentStatus, UserRole as PrismaUserRole } from '@prisma/client';
import {
  ConflictAppError,
  ForbiddenAppError,
  NotFoundAppError,
} from 'src/shared/domain/errors/app-error';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { UserRole } from 'src/shared/domain/types/enums';
import {
  endOfDay,
  startOfDay,
} from 'src/shared/domain/utils/date.utils';
import { PrismaService } from 'src/shared/infrastructure/database/prisma/prisma.service';

@Injectable()
export class CheckInUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(currentUser: AuthenticatedUser, classId: string) {
    if (currentUser.role !== UserRole.STUDENT) {
      throw new ForbiddenAppError('Solo estudiantes pueden registrar asistencia');
    }

    const classExists = await this.prisma.class.findUnique({
      where: { id: classId },
      select: { id: true },
    });

    if (!classExists) {
      throw new NotFoundAppError('Clase no encontrada');
    }

    const enrolled = await this.prisma.classEnrollment.findUnique({
      where: {
        classId_studentId: {
          classId,
          studentId: currentUser.id,
        },
      },
      select: { status: true },
    });

    if (!enrolled || enrolled.status !== EnrollmentStatus.ACTIVE) {
      throw new ForbiddenAppError('No puedes hacer check-in si no estas inscrito');
    }

    const sessionDate = startOfDay(new Date());
    const session = await this.prisma.attendanceSession.upsert({
      where: {
        classId_sessionDate: {
          classId,
          sessionDate,
        },
      },
      update: {},
      create: {
        classId,
        sessionDate,
        createdBy: currentUser.id,
      },
    });

    const existingCheckIn = await this.prisma.attendanceRecord.findUnique({
      where: {
        attendanceSessionId_studentId: {
          attendanceSessionId: session.id,
          studentId: currentUser.id,
        },
      },
      select: { id: true },
    });

    if (existingCheckIn) {
      throw new ConflictAppError('Ya registraste asistencia para esta sesion');
    }

    const attendanceRecord = await this.prisma.attendanceRecord.create({
      data: {
        attendanceSessionId: session.id,
        studentId: currentUser.id,
      },
    });

    return {
      classId,
      attendanceSessionId: session.id,
      checkedInAt: attendanceRecord.checkedInAt,
    };
  }
}

@Injectable()
export class ListClassAttendanceUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(currentUser: AuthenticatedUser, classId: string) {
    const classRecord = await this.prisma.class.findUnique({
      where: { id: classId },
      select: {
        id: true,
        name: true,
        professorId: true,
      },
    });

    if (!classRecord) {
      throw new NotFoundAppError('Clase no encontrada');
    }

    if (
      currentUser.role !== UserRole.ADMIN &&
      !(currentUser.role === UserRole.PROFESSOR && classRecord.professorId === currentUser.id)
    ) {
      throw new ForbiddenAppError();
    }

    const sessions = await this.prisma.attendanceSession.findMany({
      where: { classId },
      include: {
        records: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: { sessionDate: 'desc' },
    });

    return {
      classId: classRecord.id,
      className: classRecord.name,
      sessions: sessions.map((session) => ({
        id: session.id,
        sessionDate: session.sessionDate,
        records: session.records.map((record) => ({
          id: record.id,
          checkedInAt: record.checkedInAt,
          student: record.student,
        })),
      })),
    };
  }
}

@Injectable()
export class GetStudentAttendanceSummaryUseCase {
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
      },
    });

    if (!student || student.role !== PrismaUserRole.Estudiante) {
      throw new NotFoundAppError('Estudiante no encontrado');
    }

    const records = await this.prisma.attendanceRecord.findMany({
      where: {
        studentId,
        checkedInAt: {
          gte: startOfDay(new Date(2000, 0, 1)),
          lte: endOfDay(new Date()),
        },
      },
      include: {
        attendanceSession: {
          include: {
            class: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: { checkedInAt: 'desc' },
    });

    const byClass = records.reduce<Record<string, number>>((accumulator, record) => {
      const className = record.attendanceSession.class.name;
      accumulator[className] = (accumulator[className] ?? 0) + 1;
      return accumulator;
    }, {});

    return {
      student,
      totalCheckIns: records.length,
      byClass,
      lastCheckIn: records[0]?.checkedInAt ?? null,
    };
  }
}
