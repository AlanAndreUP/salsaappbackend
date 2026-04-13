import { UserRole } from 'src/shared/domain/types/enums';

export const TOKEN_SERVICE = 'TOKEN_SERVICE';

export interface SessionTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  name: string;
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

export interface SessionTokenService {
  generateTokens(payload: SessionTokenPayload): Promise<SessionTokens>;
  verifyRefreshToken(token: string): Promise<SessionTokenPayload>;
}
