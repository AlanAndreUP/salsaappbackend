import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { CurrentUser } from 'src/shared/infrastructure/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/shared/infrastructure/guards/jwt-auth.guard';
import { RolesGuard } from 'src/shared/infrastructure/guards/roles.guard';
import { GetDueDatesUseCase } from '../../application/use-cases/radar.use-cases';

@ApiTags('Radar')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('radar')
export class RadarController {
  constructor(private readonly getDueDatesUseCase: GetDueDatesUseCase) {}

  @Get('due-dates')
  dueDates(@CurrentUser() user: AuthenticatedUser) {
    return this.getDueDatesUseCase.execute(user);
  }
}
