import { Module } from '@nestjs/common';
import { CLASS_REPOSITORY } from './domain/repositories/class.repository';
import {
  CreateClassUseCase,
  EnrollStudentUseCase,
  GetClassDetailUseCase,
  ListClassesUseCase,
  ListClassStudentsUseCase,
  ListProfessorClassesUseCase,
  ListStudentClassesUseCase,
  RemoveStudentFromClassUseCase,
  UpdateClassUseCase,
} from './application/use-cases/class.use-cases';
import { PrismaClassRepository } from './infrastructure/persistence/prisma-class.repository';
import { ClassesController } from './presentation/controllers/classes.controller';

@Module({
  controllers: [ClassesController],
  providers: [
    ListClassesUseCase,
    GetClassDetailUseCase,
    CreateClassUseCase,
    UpdateClassUseCase,
    EnrollStudentUseCase,
    RemoveStudentFromClassUseCase,
    ListProfessorClassesUseCase,
    ListStudentClassesUseCase,
    ListClassStudentsUseCase,
    {
      provide: CLASS_REPOSITORY,
      useClass: PrismaClassRepository,
    },
  ],
  exports: [CLASS_REPOSITORY],
})
export class ClassesModule {}
