import { Module, forwardRef } from '@nestjs/common';
import { ETAController } from './eta.controller';
import { ETAService } from './eta.service';
import { PrismaModule } from '../prisma/prisma.module';
import { GoogleMapsService } from './services/google-maps.service';
import { UserModule } from '../user/user.module';
import { EventsModule } from '../events/events.module';

@Module({
  imports: [PrismaModule, UserModule, forwardRef(() => EventsModule)],
  controllers: [ETAController],
  providers: [ETAService, GoogleMapsService],
  exports: [ETAService], // Export service for use in other modules if needed
})
export class ETAModule {}
