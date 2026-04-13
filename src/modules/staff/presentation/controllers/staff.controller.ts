import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  GetProfessorDetailUseCase,
  ListProfessorsUseCase,
} from '../../application/use-cases/staff.use-cases';

@ApiTags('Staff')
@Controller('staff')
export class StaffController {
  constructor(
    private readonly listProfessorsUseCase: ListProfessorsUseCase,
    private readonly getProfessorDetailUseCase: GetProfessorDetailUseCase,
  ) {}

  @Get('professors')
  listProfessors() {
    return this.listProfessorsUseCase.execute();
  }

  @Get('professors/:id')
  getProfessorDetail(@Param('id') id: string) {
    return this.getProfessorDetailUseCase.execute(id);
  }
}
