import { Module } from '@nestjs/common';
import { ETAController } from './eta.controller';
import { ETAService } from './eta.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ETAController],
  providers: [ETAService],
  exports: [ETAService], // Export service for use in other modules if needed
})
export class ETAModule {}
