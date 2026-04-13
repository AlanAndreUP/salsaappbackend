import { Module } from '@nestjs/common';
import {
  CheckInUseCase,
  GetStudentAttendanceSummaryUseCase,
  ListClassAttendanceUseCase,
} from './application/use-cases/attendance.use-cases';
import { AttendanceController } from './presentation/controllers/attendance.controller';

@Module({
  controllers: [AttendanceController],
  providers: [
    CheckInUseCase,
    ListClassAttendanceUseCase,
    GetStudentAttendanceSummaryUseCase,
  ],
})
export class AttendanceModule {}
