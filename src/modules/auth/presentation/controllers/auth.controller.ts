import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { CurrentUser } from 'src/shared/infrastructure/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/shared/infrastructure/guards/jwt-auth.guard';
import {
  GetCurrentSessionUseCase,
  LoginUseCase,
  LogoutUseCase,
  RefreshSessionUseCase,
  RegisterStudentUseCase,
} from '../../application/use-cases/auth.use-cases';
import { LoginDto, RefreshSessionDto, RegisterStudentDto } from '../dto/auth.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerStudentUseCase: RegisterStudentUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly refreshSessionUseCase: RefreshSessionUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly getCurrentSessionUseCase: GetCurrentSessionUseCase,
  ) {}

  @Post('register/student')
  registerStudent(@Body() dto: RegisterStudentDto) {
    return this.registerStudentUseCase.execute(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.loginUseCase.execute(dto);
  }

  @Post('refresh')
  refresh(@Body() dto: RefreshSessionDto) {
    return this.refreshSessionUseCase.execute(dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  logout(@CurrentUser() user: AuthenticatedUser) {
    return this.logoutUseCase.execute({ userId: user.id });
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.getCurrentSessionUseCase.execute({ userId: user.id });
  }
}
