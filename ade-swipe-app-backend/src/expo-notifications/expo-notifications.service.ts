import { Injectable, Logger } from '@nestjs/common';
import { Expo, ExpoPushMessage } from 'expo-server-sdk';

export interface ExpoPushNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
  sound?: string;
  badge?: number;
  channelId?: string;
}

@Injectable()
export class ExpoNotificationsService {
  private readonly logger = new Logger(ExpoNotificationsService.name);
  private expo: Expo;

  constructor() {
    this.expo = new Expo();
  }

  async sendPushNotification(
    tokens: string[],
    payload: ExpoPushNotificationPayload,
  ): Promise<{ successCount: number; failureCount: number }> {
    const messages: ExpoPushMessage[] = [];

    // Validate and prepare messages
    for (const token of tokens) {
      if (!Expo.isExpoPushToken(token)) {
        this.logger.warn(`Invalid Expo push token: ${token}`);
        continue;
      }

      messages.push({
        to: token,
        sound: payload.sound || 'default',
        title: payload.title,
        body: payload.body,
        data: payload.data,
        badge: payload.badge,
        channelId: payload.channelId,
      });
    }

    if (messages.length === 0) {
      this.logger.warn('No valid Expo push tokens to send to');
      return { successCount: 0, failureCount: tokens.length };
    }

    let successCount = 0;
    let failureCount = 0;

    try {
      const chunks = this.expo.chunkPushNotifications(messages);

      for (const chunk of chunks) {
        try {
          const ticketChunk = await this.expo.sendPushNotificationsAsync(chunk);

          ticketChunk.forEach((ticket, index) => {
            if (ticket.status === 'ok') {
              successCount++;
            } else {
              failureCount++;
              this.logger.error(
                `Error sending notification to ${chunk[index].to}:`,
                ticket.message,
              );
            }
          });
        } catch (error) {
          this.logger.error('Error sending push notification chunk:', error);
          failureCount += chunk.length;
        }
      }

      this.logger.log(
        `Sent ${successCount}/${tokens.length} notifications successfully`,
      );
    } catch (error) {
      this.logger.error('Error sending push notifications:', error);
      failureCount = tokens.length;
    }

    return { successCount, failureCount };
  }

  async sendToSingleDevice(
    token: string,
    payload: ExpoPushNotificationPayload,
  ): Promise<boolean> {
    const result = await this.sendPushNotification([token], payload);
    return result.successCount > 0;
  }
}
