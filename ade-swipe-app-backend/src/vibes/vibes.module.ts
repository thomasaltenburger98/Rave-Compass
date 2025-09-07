import { Module } from '@nestjs/common';
import { VibesService } from './vibes.service';
import { VibesController } from './vibes.controller';

@Module({
  controllers: [VibesController],
  providers: [VibesService],
  exports: [VibesService],
})
export class VibesModule {}
