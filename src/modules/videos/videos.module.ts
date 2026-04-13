import { Module } from '@nestjs/common';
import {
  CreateVideoUseCase,
  GetVideoDetailUseCase,
  ListVideosUseCase,
  UpdateVideoUseCase,
} from './application/use-cases/video.use-cases';
import { VideosController } from './presentation/controllers/videos.controller';

@Module({
  controllers: [VideosController],
  providers: [
    ListVideosUseCase,
    GetVideoDetailUseCase,
    CreateVideoUseCase,
    UpdateVideoUseCase,
  ],
})
export class VideosModule {}
