import { Injectable } from '@nestjs/common';
import {
  EnrollmentStatus,
  UserRole as PrismaUserRole,
} from '@prisma/client';
import { UserRole } from 'src/shared/domain/types/enums';
import { mapPaymentStatusLabel } from 'src/shared/domain/utils/status.utils';
import { PrismaService } from 'src/shared/infrastructure/database/prisma/prisma.service';
import {
  ClassListFilters,
  ClassRecord,
  ClassRepository,
  SaveClassInput,
  UserRoleReference,
} from '../../domain/repositories/class.repository';

const classInclude = {
  professor: {
    select: {
      id: true,
      name: true,
      email: true,
      specialty: true,
      avatarUrl: true,
    },
  },
  enrollments: {
    where: { status: EnrollmentStatus.ACTIVE },
    include: {
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          paymentStatus: true,
          nextDueAt: true,
        },
      },
    },
  },
} as const;

const toClassRecord = (classItem: {
  id: string;
  name: string;
  level: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  room: string;
  createdAt: Date;
  updatedAt: Date;
  professor: {
    id: string;
    name: string;
    email: string;
    specialty: string | null;
    avatarUrl: string | null;
  };
  enrollments: Array<{
    student: {
      id: string;
      name: string;
      email: string;
      paymentStatus: string;
      nextDueAt: Date | null;
    };
  }>;
}): ClassRecord => ({
  id: classItem.id,
  name: classItem.name,
  level: classItem.level,
  dayOfWeek: classItem.dayOfWeek,
  startTime: classItem.startTime,
  endTime: classItem.endTime,
  room: classItem.room,
  professor: classItem.professor,
  students: classItem.enrollments.map((enrollment) => ({
    id: enrollment.student.id,
    name: enrollment.student.name,
    email: enrollment.student.email,
    paymentStatus: mapPaymentStatusLabel(enrollment.student.paymentStatus),
    nextDueAt: enrollment.student.nextDueAt,
  })),
  createdAt: classItem.createdAt,
  updatedAt: classItem.updatedAt,
});

@Injectable()
export class PrismaClassRepository implements ClassRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(filters: ClassListFilters): Promise<ClassRecord[]> {
    const classes = await this.prisma.class.findMany({
      where: {
        level: filters.level,
        professorId: filters.professorId,
      },
      include: classInclude,
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });

    return classes.map(toClassRecord);
  }

  async findById(id: string): Promise<ClassRecord | null> {
    const classRecord = await this.prisma.class.findUnique({
      where: { id },
      include: classInclude,
    });

    return classRecord ? toClassRecord(classRecord) : null;
  }

  async create(input: Required<SaveClassInput>): Promise<ClassRecord> {
    const classRecord = await this.prisma.class.create({
      data: {
        name: input.name,
        level: input.level,
        professorId: input.professorId,
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime,
        endTime: input.endTime,
        room: input.room,
      },
      include: classInclude,
    });

    return toClassRecord(classRecord);
  }

  async update(id: string, input: SaveClassInput): Promise<ClassRecord> {
    const classRecord = await this.prisma.class.update({
      where: { id },
      data: {
        name: input.name,
        level: input.level,
        professorId: input.professorId,
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime,
        endTime: input.endTime,
        room: input.room,
      },
      include: classInclude,
    });

    return toClassRecord(classRecord);
  }

  async enrollStudent(classId: string, studentId: string): Promise<void> {
    await this.prisma.classEnrollment.upsert({
      where: {
        classId_studentId: {
          classId,
          studentId,
        },
      },
      create: {
        classId,
        studentId,
        status: EnrollmentStatus.ACTIVE,
      },
      update: {
        status: EnrollmentStatus.ACTIVE,
      },
    });
  }

  async removeStudent(classId: string, studentId: string): Promise<void> {
    await this.prisma.classEnrollment.updateMany({
      where: {
        classId,
        studentId,
      },
      data: {
        status: EnrollmentStatus.REMOVED,
      },
    });
  }

  async listProfessorClasses(professorId: string): Promise<ClassRecord[]> {
    return this.list({ professorId });
  }

  async listStudentClasses(studentId: string): Promise<ClassRecord[]> {
    const enrollments = await this.prisma.classEnrollment.findMany({
      where: {
        studentId,
        status: EnrollmentStatus.ACTIVE,
      },
      include: {
        class: {
          include: classInclude,
        },
      },
    });

    return enrollments.map((enrollment) => toClassRecord(enrollment.class));
  }

  async findProfessorById(professorId: string): Promise<UserRoleReference | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: professorId },
      select: {
        id: true,
        role: true,
      },
    });

    return user ? { id: user.id, role: user.role as UserRole } : null;
  }

  async findStudentById(studentId: string): Promise<UserRoleReference | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        role: true,
      },
    });

    return user ? { id: user.id, role: user.role as UserRole } : null;
  }

  async isProfessorOwner(classId: string, professorId: string): Promise<boolean> {
    const count = await this.prisma.class.count({
      where: {
        id: classId,
        professorId,
      },
    });

    return count > 0;
  }

  async isStudentEnrolled(classId: string, studentId: string): Promise<boolean> {
    const count = await this.prisma.classEnrollment.count({
      where: {
        classId,
        studentId,
        status: EnrollmentStatus.ACTIVE,
      },
    });

    return count > 0;
  }
}
