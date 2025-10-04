import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { DevicesService } from './devices.service';
import { DevicesController } from './devices.controller';
import { FirebaseModule } from '../firebase/firebase.module';
import { EventsModule } from '../events/events.module';

@Module({
  imports: [PrismaModule, FirebaseModule, EventsModule],
  controllers: [DevicesController],
  providers: [DevicesService],
})
export class DevicesModule {}
