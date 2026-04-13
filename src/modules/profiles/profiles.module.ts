import { Module } from '@nestjs/common';
import { UpdateProfileUseCase } from './application/use-cases/update-profile.use-case';
import { ProfilesController } from './presentation/controllers/profiles.controller';

@Module({
  controllers: [ProfilesController],
  providers: [UpdateProfileUseCase],
})
export class ProfilesModule {}
