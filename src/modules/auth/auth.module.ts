import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AUTH_REPOSITORY } from './domain/repositories/auth.repository';
import { PASSWORD_HASHER } from './domain/services/password-hasher';
import { TOKEN_SERVICE } from './domain/services/token-service';
import {
  GetCurrentSessionUseCase,
  LoginUseCase,
  LogoutUseCase,
  RefreshSessionUseCase,
  RegisterStudentUseCase,
} from './application/use-cases/auth.use-cases';
import { PrismaAuthRepository } from './infrastructure/persistence/prisma-auth.repository';
import { BcryptPasswordHasherService } from './infrastructure/services/bcrypt-password-hasher.service';
import { JwtSessionTokenService } from './infrastructure/services/jwt-session-token.service';
import { JwtAccessStrategy } from './infrastructure/strategies/jwt-access.strategy';
import { AuthController } from './presentation/controllers/auth.controller';

@Module({
  imports: [ConfigModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [
    RegisterStudentUseCase,
    LoginUseCase,
    RefreshSessionUseCase,
    LogoutUseCase,
    GetCurrentSessionUseCase,
    JwtAccessStrategy,
    {
      provide: AUTH_REPOSITORY,
      useClass: PrismaAuthRepository,
    },
    {
      provide: PASSWORD_HASHER,
      useClass: BcryptPasswordHasherService,
    },
    {
      provide: TOKEN_SERVICE,
      useClass: JwtSessionTokenService,
    },
  ],
  exports: [JwtModule],
})
export class AuthModule {}
