import { Module } from '@nestjs/common';
import {
  GetProfessorDetailUseCase,
  ListProfessorsUseCase,
} from './application/use-cases/staff.use-cases';
import { StaffController } from './presentation/controllers/staff.controller';

@Module({
  controllers: [StaffController],
  providers: [ListProfessorsUseCase, GetProfessorDetailUseCase],
})
export class StaffModule {}
