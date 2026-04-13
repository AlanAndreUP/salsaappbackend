import { Module } from '@nestjs/common';
import { AdminQueriesUseCase } from './application/use-cases/admin.use-cases';
import { AdminController } from './presentation/controllers/admin.controller';

@Module({
  controllers: [AdminController],
  providers: [AdminQueriesUseCase],
})
export class AdminModule {}
