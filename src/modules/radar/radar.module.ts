import { Module } from '@nestjs/common';
import { GetDueDatesUseCase } from './application/use-cases/radar.use-cases';
import { RadarController } from './presentation/controllers/radar.controller';

@Module({
  controllers: [RadarController],
  providers: [GetDueDatesUseCase],
})
export class RadarModule {}
