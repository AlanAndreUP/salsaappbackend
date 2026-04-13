import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { CurrentUser } from 'src/shared/infrastructure/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/shared/infrastructure/guards/jwt-auth.guard';
import { RolesGuard } from 'src/shared/infrastructure/guards/roles.guard';
import {
  CreateVideoUseCase,
  GetVideoDetailUseCase,
  ListVideosUseCase,
  UpdateVideoUseCase,
} from '../../application/use-cases/video.use-cases';
import {
  CreateVideoDto,
  ListVideosQueryDto,
  UpdateVideoDto,
} from '../../application/dto/video.dto';

@ApiTags('Videos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('videos')
export class VideosController {
  constructor(
    private readonly listVideosUseCase: ListVideosUseCase,
    private readonly getVideoDetailUseCase: GetVideoDetailUseCase,
    private readonly createVideoUseCase: CreateVideoUseCase,
    private readonly updateVideoUseCase: UpdateVideoUseCase,
  ) {}

  @Get()
  list(@Query() query: ListVideosQueryDto) {
    return this.listVideosUseCase.execute(query);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return this.getVideoDetailUseCase.execute(id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateVideoDto,
  ) {
    return this.createVideoUseCase.execute(user, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateVideoDto,
  ) {
    return this.updateVideoUseCase.execute(user, id, dto);
  }
}
