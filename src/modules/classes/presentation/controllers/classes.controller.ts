import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { CurrentUser } from 'src/shared/infrastructure/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/shared/infrastructure/guards/jwt-auth.guard';
import { RolesGuard } from 'src/shared/infrastructure/guards/roles.guard';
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
} from '../../application/use-cases/class.use-cases';
import {
  CreateClassDto,
  EnrollStudentDto,
  ListClassesQueryDto,
  UpdateClassDto,
} from '../../application/dto/class.dto';

@ApiTags('Classes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('classes')
export class ClassesController {
  constructor(
    private readonly listClassesUseCase: ListClassesUseCase,
    private readonly getClassDetailUseCase: GetClassDetailUseCase,
    private readonly createClassUseCase: CreateClassUseCase,
    private readonly updateClassUseCase: UpdateClassUseCase,
    private readonly enrollStudentUseCase: EnrollStudentUseCase,
    private readonly removeStudentFromClassUseCase: RemoveStudentFromClassUseCase,
    private readonly listProfessorClassesUseCase: ListProfessorClassesUseCase,
    private readonly listStudentClassesUseCase: ListStudentClassesUseCase,
    private readonly listClassStudentsUseCase: ListClassStudentsUseCase,
  ) {}

  @Get()
  list(@Query() query: ListClassesQueryDto) {
    return this.listClassesUseCase.execute(query);
  }

  @Get('me/student')
  listStudentClasses(@CurrentUser() user: AuthenticatedUser) {
    return this.listStudentClassesUseCase.execute(user);
  }

  @Get('me/professor')
  listProfessorClasses(@CurrentUser() user: AuthenticatedUser) {
    return this.listProfessorClassesUseCase.execute(user);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.getClassDetailUseCase.execute(id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateClassDto,
  ) {
    return this.createClassUseCase.execute(user, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateClassDto,
  ) {
    return this.updateClassUseCase.execute(user, id, dto);
  }

  @Post(':id/enrollments')
  enrollStudent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: EnrollStudentDto,
  ) {
    return this.enrollStudentUseCase.execute(user, id, dto.studentId);
  }

  @Delete(':id/enrollments/:studentId')
  removeStudent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('studentId') studentId: string,
  ) {
    return this.removeStudentFromClassUseCase.execute(user, id, studentId);
  }

  @Get(':id/students')
  listStudents(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.listClassStudentsUseCase.execute(user, id);
  }
}
