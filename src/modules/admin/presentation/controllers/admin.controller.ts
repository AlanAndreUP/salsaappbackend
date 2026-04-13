import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { CurrentUser } from 'src/shared/infrastructure/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/shared/infrastructure/guards/jwt-auth.guard';
import { RolesGuard } from 'src/shared/infrastructure/guards/roles.guard';
import { AdminQueriesUseCase } from '../../application/use-cases/admin.use-cases';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminQueriesUseCase: AdminQueriesUseCase) {}

  @Get('dashboard')
  dashboard(@CurrentUser() user: AuthenticatedUser) {
    return this.adminQueriesUseCase.getDashboard(user);
  }

  @Get('students')
  students(
    @CurrentUser() user: AuthenticatedUser,
    @Query('q') q?: string,
  ) {
    return this.adminQueriesUseCase.listStudents(user, q);
  }

  @Get('professors')
  professors(
    @CurrentUser() user: AuthenticatedUser,
    @Query('q') q?: string,
  ) {
    return this.adminQueriesUseCase.listProfessors(user, q);
  }

  @Get('classes')
  classes(@CurrentUser() user: AuthenticatedUser) {
    return this.adminQueriesUseCase.listClasses(user);
  }

  @Get('messages')
  messages(@CurrentUser() user: AuthenticatedUser) {
    return this.adminQueriesUseCase.listMessages(user);
  }
}
