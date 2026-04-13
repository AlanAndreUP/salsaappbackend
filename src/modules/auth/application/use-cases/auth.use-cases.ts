import { Inject, Injectable } from '@nestjs/common';
import {
  BadRequestAppError,
  ConflictAppError,
  NotFoundAppError,
  UnauthorizedAppError,
} from 'src/shared/domain/errors/app-error';
import { UseCase } from 'src/shared/application/use-case';
import {
  AUTH_REPOSITORY,
  AuthRepository,
  AuthUserRecord,
  StoredRefreshToken,
} from '../../domain/repositories/auth.repository';
import {
  PASSWORD_HASHER,
  PasswordHasher,
} from '../../domain/services/password-hasher';
import {
  SessionTokenService,
  TOKEN_SERVICE,
} from '../../domain/services/token-service';
import { SessionResponseDto } from '../dto/session-response.dto';

interface RegisterStudentInput {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

interface LoginInput {
  email: string;
  password: string;
}

interface RefreshSessionInput {
  refreshToken: string;
}

interface LogoutInput {
  userId: string;
}

const toSessionPayload = (user: AuthUserRecord) => ({
  sub: user.id,
  email: user.email,
  role: user.role,
  name: user.name,
});

const issueSession = async (
  user: AuthUserRecord,
  tokenService: SessionTokenService,
): Promise<{ response: SessionResponseDto; refreshTokenExpiresAt: Date }> => {
  const tokens = await tokenService.generateTokens(toSessionPayload(user));

  return {
    refreshTokenExpiresAt: tokens.refreshTokenExpiresAt,
    response: {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
        profileComplete: user.profileComplete,
        paymentStatus: user.paymentStatus,
        nextDueAt: user.nextDueAt,
      },
    },
  };
};

@Injectable()
export class RegisterStudentUseCase
  implements UseCase<RegisterStudentInput, SessionResponseDto>
{
  constructor(
    @Inject(AUTH_REPOSITORY)
    private readonly authRepository: AuthRepository,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: SessionTokenService,
  ) {}

  async execute(input: RegisterStudentInput): Promise<SessionResponseDto> {
    const normalizedEmail = input.email.toLowerCase().trim();
    const existing = await this.authRepository.findUserByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictAppError('Ya existe un usuario con ese email');
    }

    if (input.password.length < 8) {
      throw new BadRequestAppError('La password debe tener al menos 8 caracteres');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = await this.authRepository.createStudent({
      name: input.name,
      email: normalizedEmail,
      passwordHash,
      phone: input.phone,
    });

    const issuedSession = await issueSession(user, this.tokenService);
    const refreshTokenHash = await this.passwordHasher.hash(
      issuedSession.response.refreshToken,
    );
    const activeTokens = await this.authRepository.findActiveRefreshTokensByUserId(user.id);

    await Promise.all(
      activeTokens.map((token) => this.authRepository.revokeRefreshToken(token.id)),
    );
    await this.authRepository.saveRefreshToken(
      user.id,
      refreshTokenHash,
      issuedSession.refreshTokenExpiresAt,
    );

    return issuedSession.response;
  }
}

@Injectable()
export class LoginUseCase implements UseCase<LoginInput, SessionResponseDto> {
  constructor(
    @Inject(AUTH_REPOSITORY)
    private readonly authRepository: AuthRepository,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: SessionTokenService,
  ) {}

  async execute(input: LoginInput): Promise<SessionResponseDto> {
    const user = await this.authRepository.findUserByEmail(input.email.toLowerCase().trim());
    if (!user || !user.passwordHash) {
      throw new UnauthorizedAppError('Credenciales invalidas');
    }

    if (!user.isActive) {
      throw new UnauthorizedAppError('Tu usuario esta inactivo');
    }

    const isValidPassword = await this.passwordHasher.compare(
      input.password,
      user.passwordHash,
    );
    if (!isValidPassword) {
      throw new UnauthorizedAppError('Credenciales invalidas');
    }

    const issuedSession = await issueSession(user, this.tokenService);
    const refreshTokenHash = await this.passwordHasher.hash(
      issuedSession.response.refreshToken,
    );

    await this.authRepository.revokeAllRefreshTokensByUserId(user.id);
    await this.authRepository.saveRefreshToken(
      user.id,
      refreshTokenHash,
      issuedSession.refreshTokenExpiresAt,
    );

    return issuedSession.response;
  }
}

@Injectable()
export class RefreshSessionUseCase
  implements UseCase<RefreshSessionInput, SessionResponseDto>
{
  constructor(
    @Inject(AUTH_REPOSITORY)
    private readonly authRepository: AuthRepository,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: SessionTokenService,
  ) {}

  async execute(input: RefreshSessionInput): Promise<SessionResponseDto> {
    const payload = await this.tokenService.verifyRefreshToken(input.refreshToken);
    const user = await this.authRepository.findUserById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedAppError('Sesion invalida');
    }

    const storedTokens = await this.authRepository.findActiveRefreshTokensByUserId(user.id);
    const storedToken = await this.findMatchingToken(input.refreshToken, storedTokens);

    if (!storedToken) {
      throw new UnauthorizedAppError('Refresh token invalido');
    }

    await this.authRepository.revokeRefreshToken(storedToken.id);

    const issuedSession = await issueSession(user, this.tokenService);
    const refreshTokenHash = await this.passwordHasher.hash(
      issuedSession.response.refreshToken,
    );
    await this.authRepository.saveRefreshToken(
      user.id,
      refreshTokenHash,
      issuedSession.refreshTokenExpiresAt,
    );

    return issuedSession.response;
  }

  private async findMatchingToken(
    refreshToken: string,
    storedTokens: StoredRefreshToken[],
  ): Promise<StoredRefreshToken | null> {
    for (const storedToken of storedTokens) {
      const matches = await this.passwordHasher.compare(
        refreshToken,
        storedToken.tokenHash,
      );
      if (matches) {
        return storedToken;
      }
    }

    return null;
  }
}

@Injectable()
export class LogoutUseCase implements UseCase<LogoutInput, { success: true }> {
  constructor(
    @Inject(AUTH_REPOSITORY)
    private readonly authRepository: AuthRepository,
  ) {}

  async execute(input: LogoutInput): Promise<{ success: true }> {
    await this.authRepository.revokeAllRefreshTokensByUserId(input.userId);
    return { success: true };
  }
}

@Injectable()
export class GetCurrentSessionUseCase
  implements UseCase<{ userId: string }, SessionResponseDto['user']>
{
  constructor(
    @Inject(AUTH_REPOSITORY)
    private readonly authRepository: AuthRepository,
  ) {}

  async execute(input: { userId: string }): Promise<SessionResponseDto['user']> {
    const user = await this.authRepository.findUserById(input.userId);
    if (!user) {
      throw new NotFoundAppError('Usuario no encontrado');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
      phone: user.phone,
      profileComplete: user.profileComplete,
      paymentStatus: user.paymentStatus,
      nextDueAt: user.nextDueAt,
    };
  }
}
