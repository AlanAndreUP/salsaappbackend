import { Injectable } from '@nestjs/common';
import {
  ForbiddenAppError,
  NotFoundAppError,
} from 'src/shared/domain/errors/app-error';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { UserRole } from 'src/shared/domain/types/enums';
import { PrismaService } from 'src/shared/infrastructure/database/prisma/prisma.service';

@Injectable()
export class ListVideosUseCase {
  constructor(private readonly prisma: PrismaService) {}

  execute(filters: { category?: string; level?: string }) {
    return this.prisma.video.findMany({
      where: {
        category: filters.category,
        level: filters.level,
      },
      include: {
        uploader: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: { uploadedAt: 'desc' },
    });
  }
}

@Injectable()
export class GetVideoDetailUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(videoId: string) {
    const video = await this.prisma.video.findUnique({
      where: { id: videoId },
      include: {
        uploader: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });

    if (!video) {
      throw new NotFoundAppError('Video no encontrado');
    }

    return video;
  }
}

@Injectable()
export class CreateVideoUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    currentUser: AuthenticatedUser,
    input: {
      title: string;
      description?: string;
      level: string;
      category: string;
      thumbnailUrl?: string;
      videoUrl: string;
      duration?: number;
    },
  ) {
    if (![UserRole.ADMIN, UserRole.PROFESSOR].includes(currentUser.role)) {
      throw new ForbiddenAppError();
    }

    return this.prisma.video.create({
      data: {
        ...input,
        uploadedBy: currentUser.id,
      },
      include: {
        uploader: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });
  }
}

@Injectable()
export class UpdateVideoUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    currentUser: AuthenticatedUser,
    videoId: string,
    input: {
      title?: string;
      description?: string;
      level?: string;
      category?: string;
      thumbnailUrl?: string;
      videoUrl?: string;
      duration?: number;
    },
  ) {
    const video = await this.prisma.video.findUnique({
      where: { id: videoId },
      select: {
        id: true,
        uploadedBy: true,
      },
    });

    if (!video) {
      throw new NotFoundAppError('Video no encontrado');
    }

    if (currentUser.role !== UserRole.ADMIN && video.uploadedBy !== currentUser.id) {
      throw new ForbiddenAppError();
    }

    return this.prisma.video.update({
      where: { id: videoId },
      data: input,
      include: {
        uploader: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });
  }
}
