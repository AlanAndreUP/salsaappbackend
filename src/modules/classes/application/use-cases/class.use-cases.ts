import { Inject, Injectable } from '@nestjs/common';
import {
  ForbiddenAppError,
  NotFoundAppError,
} from 'src/shared/domain/errors/app-error';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { UserRole } from 'src/shared/domain/types/enums';
import {
  CLASS_REPOSITORY,
  ClassListFilters,
  ClassRecord,
  ClassRepository,
  SaveClassInput,
} from '../../domain/repositories/class.repository';

@Injectable()
export class ListClassesUseCase {
  constructor(
    @Inject(CLASS_REPOSITORY)
    private readonly classRepository: ClassRepository,
  ) {}

  execute(filters: ClassListFilters): Promise<ClassRecord[]> {
    return this.classRepository.list(filters);
  }
}

@Injectable()
export class GetClassDetailUseCase {
  constructor(
    @Inject(CLASS_REPOSITORY)
    private readonly classRepository: ClassRepository,
  ) {}

  async execute(classId: string): Promise<ClassRecord> {
    const classRecord = await this.classRepository.findById(classId);
    if (!classRecord) {
      throw new NotFoundAppError('Clase no encontrada');
    }

    return classRecord;
  }
}

@Injectable()
export class CreateClassUseCase {
  constructor(
    @Inject(CLASS_REPOSITORY)
    private readonly classRepository: ClassRepository,
  ) {}

  async execute(
    requester: AuthenticatedUser,
    input: Required<SaveClassInput>,
  ): Promise<ClassRecord> {
    if (requester.role !== UserRole.ADMIN) {
      throw new ForbiddenAppError();
    }

    const professor = await this.classRepository.findProfessorById(input.professorId);
    if (!professor || professor.role !== UserRole.PROFESSOR) {
      throw new NotFoundAppError('Profesor no encontrado');
    }

    return this.classRepository.create(input);
  }
}

@Injectable()
export class UpdateClassUseCase {
  constructor(
    @Inject(CLASS_REPOSITORY)
    private readonly classRepository: ClassRepository,
  ) {}

  async execute(
    requester: AuthenticatedUser,
    classId: string,
    input: SaveClassInput,
  ): Promise<ClassRecord> {
    if (requester.role !== UserRole.ADMIN) {
      throw new ForbiddenAppError();
    }

    const existingClass = await this.classRepository.findById(classId);
    if (!existingClass) {
      throw new NotFoundAppError('Clase no encontrada');
    }

    if (input.professorId) {
      const professor = await this.classRepository.findProfessorById(input.professorId);
      if (!professor || professor.role !== UserRole.PROFESSOR) {
        throw new NotFoundAppError('Profesor no encontrado');
      }
    }

    return this.classRepository.update(classId, input);
  }
}

@Injectable()
export class EnrollStudentUseCase {
  constructor(
    @Inject(CLASS_REPOSITORY)
    private readonly classRepository: ClassRepository,
  ) {}

  async execute(
    requester: AuthenticatedUser,
    classId: string,
    studentId: string,
  ): Promise<{ success: true }> {
    if (requester.role !== UserRole.ADMIN) {
      throw new ForbiddenAppError();
    }

    const classRecord = await this.classRepository.findById(classId);
    if (!classRecord) {
      throw new NotFoundAppError('Clase no encontrada');
    }

    const student = await this.classRepository.findStudentById(studentId);
    if (!student || student.role !== UserRole.STUDENT) {
      throw new NotFoundAppError('Estudiante no encontrado');
    }

    await this.classRepository.enrollStudent(classId, studentId);
    return { success: true };
  }
}

@Injectable()
export class RemoveStudentFromClassUseCase {
  constructor(
    @Inject(CLASS_REPOSITORY)
    private readonly classRepository: ClassRepository,
  ) {}

  async execute(
    requester: AuthenticatedUser,
    classId: string,
    studentId: string,
  ): Promise<{ success: true }> {
    if (requester.role !== UserRole.ADMIN) {
      throw new ForbiddenAppError();
    }

    await this.classRepository.removeStudent(classId, studentId);
    return { success: true };
  }
}

@Injectable()
export class ListProfessorClassesUseCase {
  constructor(
    @Inject(CLASS_REPOSITORY)
    private readonly classRepository: ClassRepository,
  ) {}

  async execute(requester: AuthenticatedUser): Promise<ClassRecord[]> {
    if (requester.role !== UserRole.PROFESSOR) {
      throw new ForbiddenAppError('Solo profesores pueden consultar este endpoint');
    }

    return this.classRepository.listProfessorClasses(requester.id);
  }
}

@Injectable()
export class ListStudentClassesUseCase {
  constructor(
    @Inject(CLASS_REPOSITORY)
    private readonly classRepository: ClassRepository,
  ) {}

  async execute(requester: AuthenticatedUser): Promise<ClassRecord[]> {
    if (requester.role !== UserRole.STUDENT) {
      throw new ForbiddenAppError('Solo estudiantes pueden consultar este endpoint');
    }

    return this.classRepository.listStudentClasses(requester.id);
  }
}

@Injectable()
export class ListClassStudentsUseCase {
  constructor(
    @Inject(CLASS_REPOSITORY)
    private readonly classRepository: ClassRepository,
  ) {}

  async execute(requester: AuthenticatedUser, classId: string) {
    const classRecord = await this.classRepository.findById(classId);
    if (!classRecord) {
      throw new NotFoundAppError('Clase no encontrada');
    }

    if (requester.role === UserRole.ADMIN) {
      return classRecord.students;
    }

    if (requester.role === UserRole.PROFESSOR) {
      const ownsClass = await this.classRepository.isProfessorOwner(classId, requester.id);
      if (!ownsClass) {
        throw new ForbiddenAppError();
      }

      return classRecord.students;
    }

    throw new ForbiddenAppError();
  }
}
