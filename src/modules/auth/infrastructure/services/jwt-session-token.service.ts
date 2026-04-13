import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedAppError } from 'src/shared/domain/errors/app-error';
import {
  SessionTokenPayload,
  SessionTokenService,
  SessionTokens,
} from '../../domain/services/token-service';

type DurationString = `${number}${'s' | 'm' | 'h' | 'd'}`;

const parseDurationToMs = (value: string): number => {
  const normalized = value.trim();
  const match = normalized.match(/^(\d+)([smhd])$/i);

  if (!match) {
    const rawNumber = Number(normalized);
    if (!Number.isNaN(rawNumber)) {
      return rawNumber * 1000;
    }
    throw new Error(`Unsupported duration format: ${value}`);
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();

  const multiplier =
    unit === 's'
      ? 1000
      : unit === 'm'
        ? 60 * 1000
        : unit === 'h'
          ? 60 * 60 * 1000
          : 24 * 60 * 60 * 1000;

  return amount * multiplier;
};

@Injectable()
export class JwtSessionTokenService implements SessionTokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async generateTokens(payload: SessionTokenPayload): Promise<SessionTokens> {
    const accessSecret = this.configService.getOrThrow<string>('JWT_ACCESS_SECRET');
    const refreshSecret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    const accessExpiresIn =
      (this.configService.get<string>('JWT_ACCESS_EXPIRES_IN') ?? '15m') as DurationString;
    const refreshExpiresIn =
      (this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '30d') as DurationString;

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: accessSecret,
        expiresIn: accessExpiresIn,
      }),
      this.jwtService.signAsync(payload, {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      refreshTokenExpiresAt: new Date(Date.now() + parseDurationToMs(refreshExpiresIn)),
    };
  }

  async verifyRefreshToken(token: string): Promise<SessionTokenPayload> {
    try {
      const refreshSecret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
      return await this.jwtService.verifyAsync<SessionTokenPayload>(token, {
        secret: refreshSecret,
      });
    } catch {
      throw new UnauthorizedAppError('Refresh token invalido');
    }
  }
}
