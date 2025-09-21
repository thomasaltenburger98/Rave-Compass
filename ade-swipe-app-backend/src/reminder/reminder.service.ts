import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { FirebaseService } from '../firebase/firebase.service';

@Injectable()
export class ReminderService {
  private readonly logger = new Logger(ReminderService.name);

  constructor(
    private prisma: PrismaService,
    private firebaseService: FirebaseService,
  ) {}

  @Cron('* * * * *')
  async sendTestNotification() {
    try {
      // Get all users with device tokens for testing
      const usersWithTokens = await this.prisma.user.findMany({
        include: {
          deviceTokens: true,
        },
      });

      let totalNotificationsSent = 0;

      for (const user of usersWithTokens) {
        const tokens = user.deviceTokens.map((dt: any) => dt.token);

        if (tokens.length === 0) continue;

        const now = new Date();
        const timeString = now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });

        await this.firebaseService.sendPushNotification(tokens, {
          title: `Test Notification ${timeString}`,
          body: `This is a test push notification sent at ${timeString}`,
          data: {
            type: 'test',
            timestamp: now.toISOString(),
          },
        });

        totalNotificationsSent += tokens.length;
      }

      this.logger.log(`Test notification sent to ${totalNotificationsSent} devices at ${new Date().toISOString()}`);
    } catch (error) {
      this.logger.error('Error sending test notification:', error);
    }
  }

  @Cron('*/5 * * * *')
  async scanEvents() {
    try {
      const now = new Date();
      const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);

      // Find events starting in the next 2 hours that haven't been notified yet
      const upcomingEvents = await this.prisma.event.findMany({
        where: {
          startAt: {
            gte: now,
            lte: twoHoursFromNow,
          },
          // Add a field to track if notification was sent
          // notificationSent: false,
        },
        include: {
          lineup: {
            include: {
              artist: true,
            },
          },
        },
      });

      for (const event of upcomingEvents) {
        await this.sendEventReminder(event);
      }

      this.logger.log(`Processed ${upcomingEvents.length} upcoming events`);
    } catch (error) {
      this.logger.error('Error scanning events:', error);
    }
  }

  @Cron('0,30 * * * *')
  async refreshEta() {
    try {
      // Get users with active reminders and their liked events
      const usersWithReminders = await this.prisma.user.findMany({
        where: {
          settings: {
            remindersEnabled: true,
          },
        },
        include: {
          deviceTokens: true,
          settings: true,
        },
      });

      for (const user of usersWithReminders) {
        await this.updateUserEventETAs(user);
      }

      this.logger.log(`Updated ETAs for ${usersWithReminders.length} users`);
    } catch (error) {
      this.logger.error('Error refreshing ETAs:', error);
    }
  }

  private async sendEventReminder(event: any) {
    try {
      // For now, send notifications to all users with reminders enabled
      // In the future, you can filter by user preferences or event interests
      const usersWithReminders = await this.prisma.user.findMany({
        where: {
          settings: {
            remindersEnabled: true,
          },
        },
        include: {
          deviceTokens: true,
          settings: true,
        },
      });

      for (const user of usersWithReminders) {
        const tokens = user.deviceTokens.map((dt: any) => dt.token);

        if (tokens.length === 0) continue;

        const artistNames = event.lineup
          .map((lineup: any) => lineup.artist.name)
          .join(', ');

        const startTime = new Date(event.startAt).toLocaleTimeString(
          'en-US',
          {
            hour: 'numeric',
            minute: '2-digit',
          },
        );

        await this.firebaseService.sendPushNotification(tokens, {
          title: `${artistNames} starts soon!`,
          body: `Starting at ${startTime} at ${event.venue || event.city}`,
          data: {
            eventId: event.id,
            type: 'event_reminder',
          },
        });
      }

      // Mark event as notified (you'll need to add this field to schema)
      // await this.prisma.event.update({
      //   where: { id: event.id },
      //   data: { notificationSent: true },
      // });

      this.logger.log(`Sent reminders for event: ${event.name}`);
    } catch (error) {
      this.logger.error(`Error sending reminder for event ${event.id}:`, error);
    }
  }

  private async updateUserEventETAs(user: any) {
    // This would integrate with your ETA service to update travel times
    // For now, just log that we would update ETAs
    this.logger.debug(`Would update ETAs for user ${user.id}`);
  }
}
