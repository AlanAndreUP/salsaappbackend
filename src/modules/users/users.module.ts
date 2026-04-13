import { Module } from '@nestjs/common';
import { USER_REPOSITORY } from './domain/repositories/user.repository';
import {
  DeactivateUserUseCase,
  GetCurrentUserUseCase,
  GetUserByIdUseCase,
  UpdateUserUseCase,
} from './application/use-cases/user.use-cases';
import { PrismaUserRepository } from './infrastructure/persistence/prisma-user.repository';
import { UsersController } from './presentation/controllers/users.controller';

@Module({
  controllers: [UsersController],
  providers: [
    GetCurrentUserUseCase,
    GetUserByIdUseCase,
    UpdateUserUseCase,
    DeactivateUserUseCase,
    {
      provide: USER_REPOSITORY,
      useClass: PrismaUserRepository,
    },
  ],
  exports: [USER_REPOSITORY],
})
export class UsersModule {}
