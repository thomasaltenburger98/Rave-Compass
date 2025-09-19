import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReminderService {
  private readonly logger = new Logger(ReminderService.name);

  constructor(private prisma: PrismaService) {}

  @Cron('*/5 * * * *')
  async scanEvents() {
    // TODO: scan events starting within 2 hours and schedule push notifications
  }

  @Cron('0,30 * * * *')
  async refreshEta() {
    // TODO: refresh ETA every 30 minutes and reschedule jobs if needed
  }
}
