import { Module } from '@nestjs/common';
import {
  GetPaymentSummaryUseCase,
  ListPendingStudentsUseCase,
  ListStudentPaymentsUseCase,
  RegisterPaymentUseCase,
} from './application/use-cases/payment.use-cases';
import { PaymentsController } from './presentation/controllers/payments.controller';

@Module({
  controllers: [PaymentsController],
  providers: [
    RegisterPaymentUseCase,
    ListStudentPaymentsUseCase,
    ListPendingStudentsUseCase,
    GetPaymentSummaryUseCase,
  ],
})
export class PaymentsModule {}
