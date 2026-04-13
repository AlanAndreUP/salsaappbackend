import {
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { CurrentUser } from 'src/shared/infrastructure/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/shared/infrastructure/guards/jwt-auth.guard';
import { RolesGuard } from 'src/shared/infrastructure/guards/roles.guard';
import {
  CheckInUseCase,
  GetStudentAttendanceSummaryUseCase,
  ListClassAttendanceUseCase,
} from '../../application/use-cases/attendance.use-cases';

@ApiTags('Attendance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class AttendanceController {
  constructor(
    private readonly checkInUseCase: CheckInUseCase,
    private readonly listClassAttendanceUseCase: ListClassAttendanceUseCase,
    private readonly getStudentAttendanceSummaryUseCase: GetStudentAttendanceSummaryUseCase,
  ) {}

  @Post('classes/:id/check-in')
  checkIn(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.checkInUseCase.execute(user, id);
  }

  @Get('classes/:id/attendance')
  listClassAttendance(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.listClassAttendanceUseCase.execute(user, id);
  }

  @Get('students/:id/attendance-summary')
  getStudentSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.getStudentAttendanceSummaryUseCase.execute(user, id);
  }
}
