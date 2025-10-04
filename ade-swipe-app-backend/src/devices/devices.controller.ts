import {
  Controller,
  Post,
  Delete,
  Body,
  Param,
  UsePipes,
  UseGuards,
  Request,
} from '@nestjs/common';
import { DevicesService } from './devices.service';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { CreateDeviceTokenDto } from './dto/device-token.dto';
import { CreateDeviceTokenDtoSchema } from './dto/device-token.dto';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from 'src/user/user.controller';
import { FirebaseService } from 'src/firebase/firebase.service';
import { EventsService } from 'src/events/events.service';
import { ExpoNotificationsService } from 'src/expo-notifications/expo-notifications.service';

@Controller('devices')
export class DevicesController {
  constructor(
    private readonly devicesService: DevicesService,
    private readonly firebaseService: FirebaseService,
    private readonly eventsService: EventsService,
    private readonly expoNotificationsService: ExpoNotificationsService,
  ) {}

  @Post()
  @UsePipes(new ZodValidationPipe(CreateDeviceTokenDtoSchema))
  @UseGuards(JwtAuthGuard)
  create(
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateDeviceTokenDto,
  ) {
    req.user.sub; // userId from JWT payload
    return this.devicesService.create(req.user.sub, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id') id: string) {
    return this.devicesService.remove(id);
  }

  @Post('test-notification')
  @UseGuards(JwtAuthGuard)
  async testNotification(@Request() req: AuthenticatedRequest) {
    const userId = req.user.sub;

    // Get user's device tokens
    const devices = await this.devicesService.findByUserId(userId);
    if (!devices || devices.length === 0) {
      return { success: false, message: 'No device tokens found for user' };
    }

    // Get a random event
    const events = await this.eventsService.findAll({ skip: 0, take: 100 });
    if (!events || events.length === 0) {
      return { success: false, message: 'No events found' };
    }

    const randomEvent = events[Math.floor(Math.random() * events.length)];

    // Format event time
    const eventTime = new Date(randomEvent.startAt);
    const timeString = eventTime.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    // Schedule notification to be sent after 1 minute
    const tokens = devices.map((d) => d.token);
    setTimeout(async () => {
      await this.expoNotificationsService.sendPushNotification(tokens, {
        title: 'Event Starting Soon!',
        body: `Your favorite event ${randomEvent.name} starts soon! Get ready and be there at ${timeString}.`,
        data: {
          eventId: randomEvent.id,
          eventName: randomEvent.name,
          eventTime: eventTime.toISOString(),
        },
      });
    }, 60000); // 60000ms = 1 minute

    return {
      success: true,
      message: 'Test notification scheduled for 1 minute',
      event: {
        id: randomEvent.id,
        name: randomEvent.name,
        time: timeString,
      },
    };
  }
}
