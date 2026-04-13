import {
  Body,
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
  GetPaymentSummaryUseCase,
  ListPendingStudentsUseCase,
  ListStudentPaymentsUseCase,
  RegisterPaymentUseCase,
} from '../../application/use-cases/payment.use-cases';
import { RegisterPaymentDto } from '../../application/dto/payment.dto';

@ApiTags('Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly registerPaymentUseCase: RegisterPaymentUseCase,
    private readonly listStudentPaymentsUseCase: ListStudentPaymentsUseCase,
    private readonly listPendingStudentsUseCase: ListPendingStudentsUseCase,
    private readonly getPaymentSummaryUseCase: GetPaymentSummaryUseCase,
  ) {}

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.listStudentPaymentsUseCase.execute(user, user.id);
  }

  @Get('students/:studentId')
  listStudentPayments(
    @CurrentUser() user: AuthenticatedUser,
    @Param('studentId') studentId: string,
  ) {
    return this.listStudentPaymentsUseCase.execute(user, studentId);
  }

  @Post()
  registerPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RegisterPaymentDto,
  ) {
    return this.registerPaymentUseCase.execute(user, dto);
  }

  @Get('pending')
  pending(@CurrentUser() user: AuthenticatedUser) {
    return this.listPendingStudentsUseCase.execute(user);
  }

  @Get('summary')
  summary(@CurrentUser() user: AuthenticatedUser) {
    return this.getPaymentSummaryUseCase.execute(user);
  }
}
