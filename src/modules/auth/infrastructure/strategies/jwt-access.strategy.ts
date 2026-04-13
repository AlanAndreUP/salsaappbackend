import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { UserRole as PrismaUserRole } from '@prisma/client';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UnauthorizedAppError } from 'src/shared/domain/errors/app-error';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { UserRole } from 'src/shared/domain/types/enums';
import { PrismaService } from 'src/shared/infrastructure/database/prisma/prisma.service';

interface JwtPayload {
  sub: string;
  email: string;
  role: PrismaUserRole;
  name: string;
}

@Injectable()
export class JwtAccessStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        name: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedAppError('Sesion expirada o invalida');
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role as UserRole,
      name: user.name,
    };
  }
}
